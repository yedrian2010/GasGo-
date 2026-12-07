/* GASGO AI FUEL EFFICIENCY V1 */

(() => {
  "use strict";

  const normalize = value => String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  function answer(message) {
    const text = normalize(message);

    const intent =
      /\b(fuel efficiency|fuel economy|save fuel|save gas|reduce fuel consumption|improve mpg|gas mileage|ahorrar gasolina|ahorrar combustible|ahorro de combustible|ahorro de gasolina|reducir el consumo|mejorar el consumo|rendimiento de combustible|gastar menos gasolina|eficiencia de combustible)\b/.test(text);

    if (!intent) return null;

    if (/\b(p0[0-9a-f]{3}|p1[0-9a-f]{3}|repair cost|costo de reparacion)\b/.test(text)) {
      return null;
    }

    const es =
      /[¿¡áéíóúñ]|\b(ahorrar|ahorro|gasolina|combustible|consumo|rendimiento|gastar|eficiencia)\b/i
        .test(message);

    const t = (en, spanish) => es ? spanish : en;

    const result = reply => ({
      reply,
      provider: "local",
      category: "fuel-efficiency"
    });

    const App = window.GasGoApp;
    const garage = App?.state?.garage;
    const id = garage?.activeVehicleId;

    const vehicle = garage?.vehicles?.find(
      v => v.id === id
    );

    if (!vehicle) {
      return result(t(
        "Select a vehicle in My Garage to receive personalized efficiency recommendations.",
        "Selecciona un vehículo en My Garage para recibir recomendaciones personalizadas."
      ));
    }

    const name = [
      vehicle.year,
      vehicle.make,
      vehicle.model
    ].filter(Boolean).join(" ");

    const electric =
      normalize(vehicle.powertrain) === "electric";

    const lines = [
      t("GASGO EFFICIENCY ASSISTANT",
        "ASISTENTE DE EFICIENCIA GASGO"),
      "",
      name,
      ""
    ];

    if (!electric) {
      const logs = (App.state.fuelLogs || [])
        .filter(log =>
          log &&
          log.vehicleId === id &&
          Number.isFinite(Number(log.liters)) &&
          Number(log.liters) > 0 &&
          log.total != null &&
          log.total !== "" &&
          Number.isFinite(Number(log.total)) &&
          Number(log.total) >= 0
        );

      const liters = logs.reduce(
        (sum, log) => sum + Number(log.liters), 0
      );

      const spent = logs.reduce(
        (sum, log) => sum + Number(log.total), 0
      );

      lines.push(
        t("RECORDED FUEL DATA",
          "DATOS DE COMBUSTIBLE REGISTRADOS"),
        t("Recorded fill-ups: ", "Recargas registradas: ") +
          logs.length
      );

      if (logs.length) {
        lines.push(
          t("Total fuel: ", "Combustible total: ") +
            liters.toFixed(2) + " L",
          t("Total spent: ", "Gasto total: ") +
            "$" + spent.toFixed(2),
          t("Average paid price: ", "Precio promedio pagado: ") +
            "$" + (spent / liters).toFixed(3) + "/L"
        );
      } else {
        lines.push(t(
          "No valid fuel records for this vehicle.",
          "No hay registros válidos de combustible para este vehículo."
        ));
      }

      lines.push(
        "",
        t(
          "Actual MPG is unavailable because driving distance between fill-ups is not recorded.",
          "El MPG real no está disponible porque no se registra la distancia recorrida entre recargas."
        ),
        ""
      );
    }

    const reminders =
      App.getMaintenanceReminders?.(id) || [];

    const due = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due"
    );

    const soon = reminders.filter(
      r => App.getMaintenanceStatus(r) === "Due soon"
    );

    const diagnostics =
      (window.GasGoOBDHistory?.list(id) || [])
        .filter(r => r.status !== "resolved");

    lines.push(t(
      "VEHICLE-SPECIFIC RECOMMENDATIONS",
      "RECOMENDACIONES PARA TU VEHÍCULO"
    ));

    if (due.length) {
      lines.push(t(
        "- Review overdue maintenance:",
        "- Revisa el mantenimiento vencido:"
      ));

      due.forEach(r =>
        lines.push("  - " + r.type)
      );
    }

    if (soon.length) {
      lines.push(t(
        "- Plan upcoming maintenance:",
        "- Planifica los próximos servicios:"
      ));

      soon.forEach(r =>
        lines.push("  - " + r.type)
      );
    }

    if (diagnostics.length) {
      lines.push(t(
        "- Have unresolved diagnostic codes evaluated:",
        "- Solicita una evaluación de los códigos pendientes:"
      ));

      diagnostics.forEach(r =>
        lines.push(
          "  - " + r.code + " - " +
          (r.description || "")
        )
      );

      lines.push(t(
        "These codes do not confirm a specific fault or fuel consumption increase.",
        "Estos códigos no confirman una avería específica ni un aumento del consumo."
      ));
    }

    if (!due.length && !soon.length &&
        !diagnostics.length) {
      lines.push(t(
        "- No pending issues found in your recorded data.",
        "- No se encontraron problemas pendientes en tus registros."
      ));
    }

    lines.push(
      "",
      t("DRIVING RECOMMENDATIONS",
        "RECOMENDACIONES DE CONDUCCIÓN"),
      t(
        "- Maintain tire pressure according to the manufacturer's placard.",
        "- Mantén la presión de los neumáticos según la etiqueta del fabricante."
      ),
      t(
        "- Accelerate smoothly and anticipate traffic.",
        "- Acelera suavemente y anticipa el tráfico."
      ),
      t(
        "- Maintain safe, steady speeds within legal limits.",
        "- Mantén velocidades seguras y constantes dentro de los límites legales."
      ),
      t(
        "- Remove unnecessary cargo.",
        "- Retira la carga innecesaria."
      )
    );

    if (electric) {
      lines.push(
        t(
          "- Use regenerative braking when appropriate.",
          "- Aprovecha el frenado regenerativo cuando corresponda."
        ),
        t(
          "- Precondition the cabin while plugged in when supported.",
          "- Preacondiciona la cabina mientras cargas si el vehículo lo permite."
        ),
        t(
          "- Actual mi/kWh requires distance and energy records.",
          "- El rendimiento real en mi/kWh requiere registros de distancia y energía."
        )
      );
    } else {
      lines.push(
        t(
          "- Avoid unnecessary idling when safely parked.",
          "- Evita mantener el motor encendido innecesariamente cuando estés estacionado."
        ),
        t(
          "- Use the fuel grade recommended by the manufacturer.",
          "- Utiliza el grado de combustible recomendado por el fabricante."
        ),
        t(
          "- Compare fuel prices without making unnecessary detours.",
          "- Compara precios sin realizar desvíos innecesarios."
        )
      );
    }

    lines.push(
      "",
      t(
        "Recommendations are based on recorded data and general driving guidance. Savings are not guaranteed.",
        "Las recomendaciones se basan en tus registros y consejos generales de conducción. El ahorro no está garantizado."
      )
    );

    return result(lines.join("\n"));
  }

  window.GasGoAIEfficiency =
    Object.freeze({ answer });

})();
