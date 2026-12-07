/* GASGO OBD DIAGNOSTICS V1 */

(() => {
  "use strict";

  const DATA = {
    P0101: [
      "Mass Air Flow Sensor Range/Performance",
      "Dirty MAF sensor; intake leaks; wiring issues"
    ],
    P0113: [
      "Intake Air Temperature Sensor Circuit High",
      "Disconnected sensor; damaged wiring; sensor fault"
    ],
    P0128: [
      "Coolant Temperature Below Thermostat Regulating Temperature",
      "Thermostat fault; coolant temperature sensor issue"
    ],
    P0171: [
      "System Too Lean — Bank 1",
      "Vacuum leaks; fuel delivery issues; MAF sensor issues"
    ],
    P0172: [
      "System Too Rich — Bank 1",
      "Injector leaks; excessive fuel pressure; sensor issues"
    ],
    P0300: [
      "Random or Multiple Cylinder Misfire",
      "Ignition issues; fuel delivery issues; compression problems"
    ],
    P0335: [
      "Crankshaft Position Sensor A Circuit",
      "Sensor fault; wiring damage; connector issues"
    ],
    P0340: [
      "Camshaft Position Sensor A Circuit",
      "Sensor fault; wiring issues; timing problems"
    ],
    P0016: [
      "Crankshaft/Camshaft Position Correlation — Bank 1 Sensor A",
      "Timing chain or belt issues; VVT issues; sensor faults"
    ],
    P0017: [
      "Crankshaft/Camshaft Position Correlation — Bank 1 Sensor B",
      "Mechanical timing issues; VVT issues; sensor faults"
    ],
    P0401: [
      "Exhaust Gas Recirculation Flow Insufficient",
      "Restricted EGR passages; valve or control issues"
    ],
    P0420: [
      "Catalyst System Efficiency Below Threshold — Bank 1",
      "Catalyst deterioration; exhaust leaks; oxygen sensor issues"
    ],
    P0430: [
      "Catalyst System Efficiency Below Threshold — Bank 2",
      "Catalyst deterioration; exhaust leaks; oxygen sensor issues"
    ],
    P0440: [
      "Evaporative Emission Control System Malfunction",
      "EVAP leaks; fuel cap issues; valve faults"
    ],
    P0442: [
      "EVAP System Small Leak Detected",
      "Loose fuel cap; small hose leaks; seal issues"
    ],
    P0455: [
      "EVAP System Large Leak Detected",
      "Missing fuel cap; disconnected hoses; valve issues"
    ],
    P0456: [
      "EVAP System Very Small Leak Detected",
      "Fuel cap seal; small EVAP leaks"
    ],
    P0500: [
      "Vehicle Speed Sensor Malfunction",
      "Speed sensor fault; wiring or signal issues"
    ],
    P0562: [
      "System Voltage Low",
      "Battery issues; charging system faults; poor connections"
    ],
    P0700: [
      "Transmission Control System Malfunction",
      "Additional transmission module codes require inspection"
    ],
    P0741: [
      "Torque Converter Clutch Performance or Stuck Off",
      "Fluid issues; solenoid faults; torque converter issues"
    ]
  };

  for (let cylinder = 1; cylinder <= 12; cylinder++) {
    const code = "P" + String(300 + cylinder)
      .padStart(4, "0");

    DATA[code] = [
      "Cylinder " + cylinder + " Misfire Detected",
      "Spark plug; ignition coil; injector; compression issues"
    ];
  }

  function extractCodes(message) {
    return [...new Set(
      String(message || "")
        .toUpperCase()
        .match(/\b[PCBU][0-3][0-9A-F]{3}\b/g) || []
    )].slice(0,10);
  }

  function lookup(code) {
    const key = String(code || "")
      .trim()
      .toUpperCase();

    if (!Object.prototype.hasOwnProperty.call(DATA,key)) {
      return null;
    }

    const entry = DATA[key];

    const urgent =
      /^P03(?:00|0[1-9]|1[0-2])$/.test(key) ||
      ["P0016","P0017","P0562"].includes(key);

    return {
      code:key,
      description:entry[0],
      possibleCauses:entry[1].split("; "),
      priority:urgent
        ? "Prompt inspection"
        : "Inspection recommended"
    };
  }

  window.GasGoAIOBD = Object.freeze({
    extractCodes,
    lookup,
    count:Object.keys(DATA).length
  });

})();
