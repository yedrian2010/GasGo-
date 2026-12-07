/* GASGO OBD INTERFACE V1 */

(() => {
  "use strict";

  const App = window.GasGoApp;
  const H = window.GasGoOBDHistory;
  const OBD = window.GasGoAIOBD;

  if (!App || !H || !OBD) return;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action) {
    const node = element(
      "button", text, "obd-button"
    );
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function vehicleId() {
    return App.state.garage?.activeVehicleId;
  }

  function vehicleName() {
    const v = App.state.vehicle || {};

    return [v.year,v.make,v.model]
      .filter(Boolean).join(" ");
  }

  function renderCards(container, codes) {
    if (!Array.isArray(codes) || !codes.length)
      return;

    const section = element(
      "section", "", "obd-cards"
    );

    for (const code of [...new Set(codes)]) {
      const info = OBD.lookup(code);

      const card = element(
        "article", "", "obd-card"
      );

      card.append(
        element("h3",code,"obd-code"),
        element("p",info?.description ||
          "Code not available in local database"),
        element("span",info?.priority ||
          "Unknown priority","obd-priority")
      );

      const notice = element(
        "p","","obd-notice"
      );

      const save = button("Save Diagnostic",() => {
        const id = vehicleId();

        if (!id) {
          notice.textContent =
            "Add a vehicle to My Garage first.";
          return;
        }

        if (!confirm(
          "Save " + code + " to " +
          vehicleName() + "?"
        )) return;

        if (id !== vehicleId()) return;

        const result = H.add(code);

        if (result.ok) {
          notice.textContent =
            "Saved to " + vehicleName();
          save.textContent = "Saved";
          save.disabled = true;
        } else {
          notice.textContent =
            result.reason === "duplicate"
            ? "An unresolved diagnostic already exists."
            : "Unable to save diagnostic.";
        }
      });

      card.append(save,notice);
      section.append(card);
    }

    section.append(
      button("Diagnostic History",openHistory)
    );

    container.append(section);
  }

  function openHistory() {
    document.getElementById(
      "gasgoOBDHistoryModal"
    )?.remove();

    const overlay = element(
      "div","","obd-overlay"
    );

    overlay.id = "gasgoOBDHistoryModal";

    const panel = element(
      "section","","obd-panel"
    );

    panel.setAttribute("role","dialog");
    panel.setAttribute("aria-modal","true");
    panel.setAttribute(
      "aria-label","Diagnostic History"
    );

    const selectedVehicle = vehicleId();

    function render() {
      panel.replaceChildren();

      panel.append(
        button("Close",() => overlay.remove()),
        element("h2","Diagnostic History"),
        element("p",vehicleName() ||
          "No active vehicle","obd-notice")
      );

      if (selectedVehicle !== vehicleId()) {
        overlay.remove();
        return;
      }

      const stats = H.summary();

      const summary = element(
        "div","","obd-summary"
      );

      for (const [name,value] of [
        ["Active",stats.active],
        ["Inspection",stats.inspection],
        ["Resolved",stats.resolved]
      ]) {
        const item = element("div");
        item.append(
          element("strong",String(value)),
          element("span",name)
        );
        summary.append(item);
      }

      panel.append(summary);

      const records = H.list();

      if (!records.length) {
        panel.append(
          element("p",
            "No diagnostics saved for this vehicle.")
        );
      }

      for (const record of records) {
        const card = element(
          "article","","obd-card"
        );

        const date = new Date(
          record.detectedAt
        ).toLocaleString("en-US",{
          timeZone:"America/Puerto_Rico"
        });

        card.append(
          element("h3",record.code,"obd-code"),
          element("p",record.description),
          element("p","Detected: "+date,
            "obd-notice")
        );

        const select = element(
          "select","","obd-select"
        );

        select.setAttribute(
          "aria-label","Diagnostic status"
        );

        for (const [value,label] of [
          ["active","Active"],
          ["inspection","Under Inspection"],
          ["resolved","Resolved"]
        ]) {
          const option = element("option",label);
          option.value = value;
          select.append(option);
        }

        select.value = record.status;

        select.addEventListener("change",() => {
          if (selectedVehicle !== vehicleId() ||
              !H.updateStatus(record.id,select.value)) {
            alert("Unable to update diagnostic.");
          }
          render();
        });

        const remove = button("Delete",() => {
          if (!confirm("Delete this diagnostic?"))
            return;

          if (selectedVehicle !== vehicleId() ||
              !H.remove(record.id)) {
            alert("Unable to delete diagnostic.");
          }

          render();
        });

        remove.classList.add("obd-delete");

        card.append(select,remove);
        panel.append(card);
      }
    }

    overlay.append(panel);

    overlay.addEventListener("click",event => {
      if (event.target === overlay)
        overlay.remove();
    });

    document.body.append(overlay);
    render();
  }

  window.GasGoOBDUI = Object.freeze({
    renderCards,
    openHistory
  });

})();


/* GASGO GARAGE OBD ACCESS V1 */

(() => {
  "use strict";

  const App = window.GasGoApp;
  const UI = window.GasGoOBDUI;
  const H = window.GasGoOBDHistory;

  if (!App || !UI || !H ||
      typeof App.renderGarageList !== "function")
    return;

  const original = App.renderGarageList;

  App.renderGarageList = function (...args) {
    const result = original.apply(this,args);

    const panel = document.getElementById(
      "gasgo-garage-list"
    );

    if (!panel) return result;

    panel.querySelectorAll(
      ".gasgo-garage-obd-button"
    ).forEach(node => node.remove());

    const items = panel.querySelectorAll(
      ".garage-vehicle-item"
    );

    const garage = App.state.garage;

    garage.vehicles.forEach((vehicle,index) => {
      if (vehicle.id !== garage.activeVehicleId)
        return;

      const item = items[index];

      if (!item) return;

      const records = H.list(vehicle.id);

      const unresolved = records.filter(
        r => r.status !== "resolved"
      ).length;

      const button = document.createElement("button");

      button.type = "button";

      button.className =
        "secondary full-button mt-10 gasgo-garage-obd-button";

      button.textContent = unresolved
        ? "Diagnostic History - " + unresolved + " open"
        : "Diagnostic History";

      button.onclick = () => {
        if (App.state.garage.activeVehicleId === vehicle.id)
          UI.openHistory();
      };

      item.appendChild(button);
    });

    return result;
  };
})();
