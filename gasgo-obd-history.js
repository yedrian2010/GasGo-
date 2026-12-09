/* GASGO VEHICLE DIAGNOSTIC HISTORY V1 */

(() => {
  "use strict";

  const KEY = "gasgoOBDHistoryV1";
  const App = window.GasGoApp;

  const STATUSES = [
    "active",
    "inspection",
    "resolved"
  ];

  function read() {
    try {
      const data = JSON.parse(
        localStorage.getItem(KEY) || "[]"
      );

      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function write(records) {
    try {
      if (window.GasGoCloudDiagnostics) {
        return window.GasGoCloudDiagnostics.saveLocal(records);
      }

      localStorage.setItem(
        KEY,
        JSON.stringify(records)
      );
      return true;
    } catch {
      return false;
    }
  }

  function activeVehicleId() {
    return App?.state?.garage?.activeVehicleId || null;
  }

  function add(code) {
    const vehicleId = activeVehicleId();

    if (!vehicleId) {
      return {
        ok:false,
        reason:"no_vehicle"
      };
    }

    const key = String(code || "")
      .trim().toUpperCase();

    if (!/^[PCBU][0-3][0-9A-F]{3}$/.test(key)) {
      return {
        ok:false,
        reason:"invalid_code"
      };
    }

    const records = read();

    const duplicate = records.find(record =>
      record.vehicleId === vehicleId &&
      record.code === key &&
      record.status !== "resolved"
    );

    if (duplicate) {
      return {
        ok:false,
        reason:"duplicate",
        record:duplicate
      };
    }

    const vehicle = App.state.vehicle || {};
    const info = window.GasGoAIOBD?.lookup(key);

    const record = {
      id:globalThis.crypto.randomUUID(),
      vehicleId,
      vehicleName:[
        vehicle.year,
        vehicle.make,
        vehicle.model
      ].filter(Boolean).join(" "),
      code:key,
      description:info?.description ||
        "Code not available in local database",
      priority:info?.priority || "Unknown",
      status:"active",
      detectedAt:new Date().toISOString(),
      updatedAt:new Date().toISOString(),
      resolvedAt:null
    };

    records.unshift(record);

    return write(records)
      ? {ok:true,record}
      : {ok:false,reason:"storage_error"};
  }

  function list(vehicleId = activeVehicleId()) {
    if (!vehicleId) return [];

    return read()
      .filter(record => record.vehicleId === vehicleId)
      .sort((a,b) =>
        b.detectedAt.localeCompare(a.detectedAt)
      );
  }

  function updateStatus(id,status) {
    if (!STATUSES.includes(status)) return false;

    const records = read();

    const record = records.find(item =>
      item.id === id &&
      item.vehicleId === activeVehicleId()
    );

    if (!record) return false;

    record.status = status;
    record.updatedAt = new Date().toISOString();

    record.resolvedAt = status === "resolved"
      ? record.resolvedAt || record.updatedAt
      : null;

    return write(records);
  }

  function remove(id) {
    const records = read();

    const filtered = records.filter(record =>
      !(record.id === id &&
        record.vehicleId === activeVehicleId())
    );

    if (filtered.length === records.length)
      return false;

    return write(filtered);
  }

  function summary() {
    const records = list();

    return {
      total:records.length,
      active:records.filter(
        r => r.status === "active"
      ).length,
      inspection:records.filter(
        r => r.status === "inspection"
      ).length,
      resolved:records.filter(
        r => r.status === "resolved"
      ).length
    };
  }

  window.GasGoOBDHistory = Object.freeze({
    add,
    list,
    updateStatus,
    remove,
    summary
  });

})();
