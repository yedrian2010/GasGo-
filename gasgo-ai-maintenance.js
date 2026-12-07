/* GASGO AI MAINTENANCE V1 */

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
      /\b(maintenance|mantenimiento|service due|service reminders|oil change|cambio de aceite|servicios pendientes|proximo servicio|preventive maintenance)\b/.test(text);

    if (!intent) return null;

    if (/\b(how to|how much|como cambiar|como reparar|cuanto cuesta|repair cost)\b/.test(text)) {
      return null;
    }

    const es =
      /\b(mantenimiento|cambio|aceite|servicios|proximo|necesita|necesito|carro|vehiculo|que)\b/.test(text);

    const App = window.GasGoApp;
    const garage = App?.state?.garage;
    const id = garage?.activeVehicleId;

    const vehicle = garage?.vehicles?.find(
      v => v.id === id
    );

    const result = reply => ({
      reply,
      provider: "local",
      category: "maintenance"
    });

    if (!vehicle) {
      return result(es
        ? "Selecciona un vehiculo en My Garage primero."
        : "Select a vehicle in My Garage first.");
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

    const diagnostics =
      (window.GasGoOBDHistory?.list(id) || [])
        .filter(r => r.status !== "resolved");

    const due = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due"
    );

    const soon = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due soon"
    );

    const scheduled = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Scheduled"
    );

    const lines = [
      es ? "Asistente de mantenimiento" :
        "Maintenance Assistant",
      "",
      name,
      (es ? "Odometro: " : "Odometer: ") +
        (mileage == null
          ? (es ? "No registrado" : "Not recorded")
          : Number(mileage).toLocaleString() + " mi"),
      ""
    ];

    function section(title, items, format) {
      lines.push(title);

      if (!items.length) {
        lines.push(es ? "Ninguno registrado." :
          "None recorded.");
      } else {
        items.forEach(item =>
          lines.push("- " + format(item))
        );
      }

      lines.push("");
    }

    function service(record) {
      return [
        record.type,
        record.nextDate,
        record.nextMileage != null
          ? record.nextMileage + " mi"
          : null
      ].filter(Boolean).join(" | ");
    }

    section(
      es ? "DIAGNOSTICOS PENDIENTES" :
        "OPEN DIAGNOSTICS",
      diagnostics,
      r => r.code + " - " + r.description +
        " (" + r.priority + ")"
    );

    section(
      es ? "PRIORIDAD ALTA - Servicios vencidos" :
        "HIGH PRIORITY - Services due",
      due,
      service
    );

    section(
      es ? "PROXIMOS SERVICIOS" :
        "SERVICES DUE SOON",
      soon,
      service
    );

    section(
      es ? "MANTENIMIENTO PROGRAMADO" :
        "SCHEDULED MAINTENANCE",
      scheduled,
      service
    );

    lines.push(
      (es ? "Servicios registrados: " :
        "Recorded services: ") + records.length,
      ""
    );

    if (mileage == null) {
      lines.push(es
        ? "Actualiza el odometro para evaluar recordatorios por millaje."
        : "Update your odometer to evaluate mileage-based reminders.");
    }

    if (!reminders.length) {
      lines.push(es
        ? "No tienes recordatorios registrados. Consulta el manual del fabricante y configura los proximos servicios."
        : "No service reminders are recorded. Check your owner's manual and configure upcoming services.");
    }

    if (diagnostics.length) {
      lines.push(es
        ? "Los codigos pendientes requieren evaluacion. No confirman por si solos una pieza defectuosa."
        : "Open diagnostic codes require evaluation. They do not confirm a failed component.");
    }

    lines.push("", es
      ? "Este informe utiliza tus registros. No sustituye una inspeccion ni el programa de mantenimiento del fabricante."
      : "This report uses your records. It does not replace an inspection or the manufacturer's maintenance schedule.");

    return result(lines.join("\n"));
  }

  window.GasGoAIMaintenance =
    Object.freeze({ answer });

})();
