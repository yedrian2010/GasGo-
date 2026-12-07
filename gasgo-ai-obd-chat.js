/* GASGO OBD CHAT V1 */

(() => {
  "use strict";

  const ES = {
    P0101: "Rendimiento incorrecto del sensor de flujo de aire MAF",
    P0113: "Señal alta del sensor de temperatura del aire",
    P0128: "Temperatura del refrigerante inferior a la esperada",
    P0171: "Mezcla demasiado pobre — Banco 1",
    P0172: "Mezcla demasiado rica — Banco 1",
    P0300: "Fallo de encendido aleatorio o múltiple",
    P0335: "Circuito del sensor de posición del cigüeñal",
    P0340: "Circuito del sensor de posición del árbol de levas",
    P0016: "Correlación incorrecta entre cigüeñal y árbol de levas — Sensor A",
    P0017: "Correlación incorrecta entre cigüeñal y árbol de levas — Sensor B",
    P0401: "Flujo insuficiente del sistema EGR",
    P0420: "Eficiencia del catalizador inferior al límite — Banco 1",
    P0430: "Eficiencia del catalizador inferior al límite — Banco 2",
    P0440: "Fallo del sistema EVAP",
    P0442: "Fuga pequeña en el sistema EVAP",
    P0455: "Fuga grande en el sistema EVAP",
    P0456: "Fuga muy pequeña en el sistema EVAP",
    P0500: "Fallo del sensor de velocidad",
    P0562: "Voltaje bajo del sistema eléctrico",
    P0700: "Fallo del sistema de control de transmisión",
    P0741: "Rendimiento incorrecto del embrague del convertidor de torque"
  };

  for (let i = 1; i <= 12; i++) {
    ES["P" + String(300+i).padStart(4,"0")] =
      "Fallo de encendido en el cilindro " + i;
  }

  function spanishCauses(code) {
    if (/^P03(?:00|0[1-9]|1[0-2])$/.test(code))
      return "Bujías, bobinas, inyectores o problemas de compresión.";

    if (["P0016","P0017"].includes(code))
      return "Problemas de sincronización, correa o cadena de distribución, sistema VVT o sensores.";

    if (["P0420","P0430"].includes(code))
      return "Deterioro del catalizador, fugas de escape o problemas con sensores de oxígeno.";

    if (/^P04(?:40|42|55|56)$/.test(code))
      return "Tapa de combustible, mangueras, sellos o válvulas del sistema EVAP.";

    const causes = {
      P0101:"Sensor MAF sucio, fugas de admisión o cableado.",
      P0113:"Sensor desconectado, cableado dañado o sensor defectuoso.",
      P0128:"Termostato o sensor de temperatura.",
      P0171:"Fugas de vacío, suministro de combustible o sensor MAF.",
      P0172:"Inyectores, presión de combustible o sensores.",
      P0335:"Sensor, conexiones o cableado.",
      P0340:"Sensor, cableado o sincronización.",
      P0401:"Conductos EGR obstruidos o problemas de control.",
      P0500:"Sensor de velocidad, cableado o señal.",
      P0562:"Batería, alternador o conexiones eléctricas.",
      P0700:"Fallo registrado por el módulo de transmisión.",
      P0741:"Fluido, solenoides o convertidor de torque."
    };

    return causes[code] ||
      "Requiere una inspección específica.";
  }

  function safety(code, es) {
    if (/^P03(?:00|0[1-9]|1[0-2])$/.test(code)) {
      return es
        ? "Si la luz Check Engine parpadea o el motor tiembla fuertemente, detente en un lugar seguro y solicita asistencia."
        : "If the check engine light flashes or the engine shakes severely, pull over safely and seek assistance.";
    }

    if (["P0016","P0017"].includes(code)) {
      return es
        ? "Requiere inspección pronta. Si hay ruido metálico, pérdida de potencia o apagones, no continúes conduciendo."
        : "Prompt inspection is recommended. If there is metallic noise, power loss or stalling, stop driving safely.";
    }

    return es
      ? "Solicita una inspección. Si hay humo, sobrecalentamiento, pérdida de potencia severa o una advertencia roja, detente de forma segura."
      : "Arrange an inspection. If there is smoke, overheating, severe power loss or a red warning light, pull over safely.";
  }

  function answer(message) {
    const OBD = window.GasGoAIOBD;
    if (!OBD) return null;

    const codes = OBD.extractCodes(message);
    if (!codes.length) return null;

    const es =
      /[¿¡áéíóúñ]|\b(que|significa|tengo|codigo|carro|motor|puedo|ayuda|codigos)\b/i
        .test(message);

    // Detailed repair and cost questions
    // remain with the general assistant.
    const normalized = String(message)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    if (/cuanto cuesta|cuanto costaria|how much|repair cost|precio de reparacion|costo de reparacion|como reparar|como arreglar|how to fix|how to repair|paso a paso|step by step/.test(normalized)) {
      return null;
    }

    const entries = codes.map(code => {
      const item = OBD.lookup(code);

      if (!item) {
        return es
          ? code + ": No disponible en la base local. Consulta la documentación del fabricante."
          : code + ": Not available in the local database. Consult manufacturer documentation.";
      }

      const description = es
        ? ES[code] || item.description
        : item.description;

      const causes = es
        ? spanishCauses(code)
        : item.possibleCauses.join("; ");

      const priority = es
        ? item.priority === "Prompt inspection"
          ? "Inspección pronta"
          : "Inspección recomendada"
        : item.priority;

      return [
        code + " — " + description,
        "",
        (es ? "Prioridad: " : "Priority: ") + priority,
        "",
        (es ? "Posibles causas: " : "Possible causes: ") + causes,
        "",
        safety(code,es)
      ].join("\n");
    });

    const reply = entries.join("\n\n────────\n\n") +
      "\n\n" + (es
        ? "Un código OBD-II no confirma por sí solo una pieza defectuosa. Se necesitan pruebas de diagnóstico."
        : "An OBD-II code alone does not confirm a failed component. Diagnostic testing is required.");

    return {
      reply,
      provider:"local",
      category:"obd",
      codes
    };
  }

  window.GasGoAIOBDChat = Object.freeze({answer});

})();
