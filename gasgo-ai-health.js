/* GASGO AI VEHICLE HEALTH V1 */

(() => {
  "use strict";

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function answer(message) {
    const text = normalize(message);

    const intent =
      /\b(vehicle health|health report|car health|vehicle condition|vehicle status|estado de mi carro|estado de mi vehiculo|salud de mi carro|salud de mi vehiculo|informe del vehiculo|informe de salud)\b/.test(text);

    if (!intent) return null;

    const es =
      /\b(estado|salud|informe|carro|vehiculo)\b/.test(text);

    const t = (english, spanish) =>
      es ? spanish : english;

    const result = reply => ({
      reply,
      provider: "local",
      category: "vehicle-health"
    });

    const App = window.GasGoApp;
    const garage = App?.state?.garage;
    const id = garage?.activeVehicleId;

    const vehicle = garage?.vehicles?.find(
      v => v.id === id
    );

    if (!vehicle) {
      return result(t(
        "Select a vehicle in My Garage first.",
        "Selecciona un vehículo en My Garage primero."
      ));
    }

    const name = [
      vehicle.year,
      vehicle.make,
      vehicle.model
    ].filter(Boolean).join(" ");

    const mileage =
      App.state.maintenance?.odometers?.[id];

    const records =
      App.getMaintenanceRecords(id);

    const reminders =
      App.getMaintenanceReminders(id);

    const history =
      window.GasGoOBDHistory?.list(id) || [];

    const open = history.filter(
      r => r.status !== "resolved"
    );

    const resolved = history.filter(
      r => r.status === "resolved"
    );

    const due = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due"
    );

    const soon = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due soon"
    );

    const scheduled = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Scheduled"
    );

    let status;

    if (open.length || due.length) {
      status = t(
        "Needs attention",
        "Requiere atención"
      );
    } else if (soon.length) {
      status = t(
        "Maintenance upcoming",
        "Mantenimiento próximo"
      );
    } else if (!history.length && !reminders.length) {
      status = t(
        "Insufficient records",
        "Registros insuficientes"
      );
    } else {
      status = t(
        "No pending issues in recorded data",
        "Sin problemas pendientes en los registros"
      );
    }

    const lines = [
      t("VEHICLE HEALTH REPORT",
        "INFORME DEL VEHÍCULO"),
      "",
      name,
      t("Status: ", "Estado: ") + status,
      t("Odometer: ", "Odómetro: ") +
        (mileage == null
          ? t("Not recorded", "No registrado")
          : Number(mileage).toLocaleString() + " mi"),
      "",
      t("DIAGNOSTICS", "DIAGNÓSTICOS"),
      t("Open codes: ", "Códigos pendientes: ") +
        open.length,
      t("Resolved codes: ", "Códigos resueltos: ") +
        resolved.length
    ];

    open.forEach(r => {
      lines.push(
        "- " + r.code + " - " +
        (r.description || "") +
        (r.priority ? " (" + r.priority + ")" : "")
      );
    });

    lines.push(
      "",
      t("MAINTENANCE", "MANTENIMIENTO"),
      t("Overdue services: ", "Servicios vencidos: ") +
        due.length,
      t("Upcoming services: ", "Servicios próximos: ") +
        soon.length,
      t("Scheduled services: ", "Servicios programados: ") +
        scheduled.length,
      t("Recorded services: ", "Servicios registrados: ") +
        records.length
    );

    due.forEach(r => {
      lines.push(
        "- " + (r.type || t("Service", "Servicio"))
      );
    });

    lines.push(
      "",
      t("RECOMMENDED ACTIONS", "ACCIONES RECOMENDADAS")
    );

    const actions = [];

    if (open.length) {
      actions.push(t(
        "Have unresolved diagnostic codes evaluated.",
        "Solicita una evaluación de los códigos pendientes."
      ));
    }

    if (due.length) {
      actions.push(t(
        "Review and address overdue maintenance.",
        "Revisa y atiende el mantenimiento vencido."
      ));
    }

    if (soon.length) {
      actions.push(t(
        "Plan upcoming maintenance.",
        "Planifica los próximos servicios."
      ));
    }

    if (mileage == null) {
      actions.push(t(
        "Update the vehicle odometer.",
        "Actualiza el odómetro del vehículo."
      ));
    }

    if (!reminders.length) {
      actions.push(t(
        "Configure service reminders using the manufacturer's schedule.",
        "Configura recordatorios según el programa del fabricante."
      ));
    }

    if (!actions.length) {
      actions.push(t(
        "Keep vehicle records updated.",
        "Mantén actualizados los registros del vehículo."
      ));
    }

    actions.forEach((action, index) => {
      lines.push((index + 1) + ". " + action);
    });

    lines.push(
      "",
      t(
        "This report uses recorded data only. It cannot confirm mechanical condition or vehicle safety.",
        "Este informe utiliza únicamente los datos registrados. No confirma la condición mecánica ni la seguridad del vehículo."
      )
    );

    return result(lines.join("\n"));
  }

  window.GasGoAIHealth =
    Object.freeze({ answer });

})();
