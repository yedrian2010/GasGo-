
/* GASGO CLOUD FUEL LOG V1 */

(() => {
    "use strict";

    const App = window.GasGoApp;
    const storageKey = App.STORAGE.fuelLogs;
    const ownerKey = "gasgoFuelOwnerV1";

    let owner = localStorage.getItem(ownerKey) || "guest";
    let client = null;
    let userId = null;
    let generation = 0;
    let busy = false;

    const accountKey = id =>
        "gasgoAccountFuelLogsV1:" + id;

    const snapshot = () =>
        JSON.parse(JSON.stringify(App.state.fuelLogs || []));

    function valid(logs) {
        return Array.isArray(logs) &&
            logs.every(log =>
                log &&
                typeof log === "object" &&
                typeof log.id === "string"
            ) &&
            new Set(logs.map(log => log.id)).size === logs.length;
    }

    function storeAccount(logs = snapshot()) {
        if (!valid(logs)) {
            throw new Error("Invalid fuel logs");
        }

        localStorage.setItem(
            accountKey(owner),
            JSON.stringify(logs)
        );
    }

    function applyLogs(logs) {
        if (!valid(logs)) {
            throw new Error("Invalid fuel logs");
        }

        localStorage.setItem(
            storageKey,
            JSON.stringify(logs)
        );

        App.state.fuelLogs = logs;
        App.state.dashboardVehicleFilter = "all";

        App.renderDashboard();
    }

    function switchAccount(next) {
        const target = next || "guest";

        if (target === owner) return;

        const previous = snapshot();

        storeAccount(previous);

        const raw = localStorage.getItem(
            accountKey(target)
        );

        const logs = raw ? JSON.parse(raw) : [];

        if (!valid(logs)) {
            throw new Error("Invalid account fuel logs");
        }

        localStorage.setItem(
            storageKey,
            JSON.stringify(logs)
        );

        localStorage.setItem(ownerKey, target);

        owner = target;

        App.state.fuelLogs = logs;
        App.state.dashboardVehicleFilter = "all";

        App.renderDashboard();
    }


    /* GASGO CLOUD FUEL LOG V2 */

    let syncTimer = null;
    let applyingCloud = false;

    const metaKey = uid =>
        "gasgoFuelSyncMetaV2:" + uid;

    function readMeta(uid) {
        try {
            return JSON.parse(
                localStorage.getItem(metaKey(uid))
            ) || {};
        } catch {
            return {};
        }
    }

    function writeMeta(uid, meta) {
        localStorage.setItem(
            metaKey(uid),
            JSON.stringify(meta)
        );
    }

    function queueSync(delay = 1500) {
        clearTimeout(syncTimer);

        if (!userId || owner !== userId) return;

        const uid = userId;
        const token = generation;

        syncTimer = setTimeout(() => {
            if (uid !== userId ||
                token !== generation ||
                owner !== uid) return;

            if (!navigator.onLine) {
                status("Offline. Fuel history saved locally.");
                return;
            }

            if (busy) {
                queueSync(1000);
                return;
            }

            run(readMeta(uid).dirty
                ? "auto"
                : "check");

        }, delay);
    }

    function markDirty() {
        if (applyingCloud ||
            !userId ||
            owner !== userId) return;

        writeMeta(userId, {
            ...readMeta(userId),
            dirty: true
        });

        status("Fuel changes pending sync.");
        queueSync();
    }

    window.addEventListener("online", () => {
        queueSync(500);
    });

    window.addEventListener("offline", () => {
        if (userId) {
            status("Offline. Fuel history available locally.");
        }
    });


    const originalSave = App.saveStorage;

    App.saveStorage = function(key, value) {
        const result = originalSave.apply(this, arguments);

        if (result && key === storageKey) {
            try {
                storeAccount(value);
                markDirty();
            } catch (error) {
                console.error("Fuel account storage:", error);
                status("Account storage failed.");
            }
        }

        return result;
    };

    function status(message) {
        const el = document.getElementById(
            "gasgoCloudFuelStatus"
        );

        if (el) el.textContent = message;
    }

    function render() {
        const list = document.getElementById("fuelLogList");

        if (!list) return;

        let panel = document.getElementById(
            "gasgoCloudFuelPanel"
        );

        if (!panel) {
            panel = document.createElement("section");
            panel.id = "gasgoCloudFuelPanel";

            panel.style.cssText =
                "margin:16px 0;padding:16px;" +
                "border:1px solid rgba(128,128,128,.25);" +
                "border-radius:16px;";

            panel.innerHTML = `
                <strong>Cloud Fuel Log</strong>
                <p style="font-size:12px;opacity:.7">
                    Automatically sync and restore your fuel history.
                </p>
                <p id="gasgoCloudFuelStatus"
                   role="status"
                   style="font-size:12px">
                    Sign in to use cloud storage.
                </p>
                <div style="display:grid;gap:8px">
                    <button type="button"
                        data-fuel-cloud="backup">
                        Back Up Fuel History
                    </button>
                    <button type="button"
                        data-fuel-cloud="restore">
                        Restore Fuel History
                    </button>
                </div>
            `;

            document.getElementById("settings-cloud-fuel").append(panel);

            panel.querySelectorAll("button").forEach(button => {
                button.style.cssText =
                    "padding:12px;border-radius:12px;" +
                    "border:1px solid rgba(128,128,128,.3);" +
                    "background:transparent;color:inherit;" +
                    "font:inherit;cursor:pointer;";

                button.onclick = () =>
                    run(button.dataset.fuelCloud);
            });
        }

        panel.querySelectorAll("button").forEach(button => {
            button.disabled = !userId || busy;
            button.style.opacity = button.disabled ? ".5" : "1";
        });
    }

    async function run(action) {
        if (busy || !client || !userId ||
            owner !== userId) return;

        if (!navigator.onLine) {
            status("Offline. Fuel history available locally.");
            return;
        }

        const uid = userId;
        const token = generation;
        const db = client;

        const current = () =>
            userId === uid &&
            owner === uid &&
            generation === token;

        const initialLogs = JSON.stringify(snapshot());

        busy = true;
        render();

        try {
            status("Connecting to Cloud Fuel Log...");

            const {data, error} = await db
                .from("gasgo_fuel_logs")
                .select("fuel_logs,revision,updated_at")
                .eq("user_id", uid)
                .maybeSingle();

            if (!current()) return;
            if (error) throw error;

            const meta = readMeta(uid);

            if (action === "check") {
                const local = snapshot();

                if (meta.dirty ||
                    JSON.stringify(local) !== initialLogs) {
                    status("Local fuel changes protected.");

                    if (meta.dirty) queueSync();

                    return;
                }

                if (!data) {
                    status(meta.revision != null
                        ? "Cloud history missing. Local data protected."
                        : "No cloud fuel history found.");
                    return;
                }

                if (!valid(data.fuel_logs)) {
                    status("Invalid cloud fuel history.");
                    return;
                }

                if (meta.revision != null &&
                    Number(data.revision) <
                    Number(meta.revision)) {
                    status("Older cloud revision. Local data protected.");
                    return;
                }

                if (String(meta.revision) ===
                    String(data.revision)) {
                    status("Fuel history synchronized.");
                    return;
                }

                if (meta.revision == null &&
                    local.length > 0) {
                    status("Existing local history. Restore or back up manually.");
                    return;
                }
            }

            if (action === "backup" ||
                action === "auto") {

                const automatic = action === "auto";

                if (automatic && !meta.dirty) return;

                if (automatic && data &&
                    String(meta.revision) !==
                    String(data.revision)) {
                    status("Fuel cloud conflict. Restore or back up manually.");
                    return;
                }

                if (automatic && !data &&
                    meta.revision != null) {
                    status("Cloud history missing. Sync paused.");
                    return;
                }
                const logs = snapshot();

                if (!valid(logs)) {
                    throw new Error("Invalid local fuel history");
                }

                if (!automatic && !window.confirm(
                    "Replace your cloud fuel history with " +
                    logs.length + " local records?"
                )) {
                    status("Backup cancelled.");
                    return;
                }

                if (!current()) return;

                let result;

                if (data) {
                    result = await db
                        .from("gasgo_fuel_logs")
                        .update({
                            fuel_logs: logs,
                            revision: Number(data.revision) + 1,
                            updated_at: new Date().toISOString()
                        })
                        .eq("user_id", uid)
                        .eq("revision", data.revision)
                        .select("revision")
                        .maybeSingle();
                } else {
                    result = await db
                        .from("gasgo_fuel_logs")
                        .insert({
                            user_id: uid,
                            fuel_logs: logs,
                            revision: 1
                        })
                        .select("revision")
                        .single();
                }

                if (!current()) return;
                if (result.error) throw result.error;

                if (!result.data) {
                    status("Cloud conflict. Backup cancelled.");
                    return;
                }

                const changed =
                    JSON.stringify(snapshot()) !==
                    JSON.stringify(logs);

                writeMeta(uid, {
                    revision: result.data.revision,
                    dirty: changed
                });

                status(changed
                    ? "More fuel changes pending."
                    : automatic
                        ? "Fuel history synchronized."
                        : "Fuel history backed up successfully.");

                if (changed) queueSync();
            }

            if (action === "restore" ||
                action === "check") {
                if (!data) {
                    status("No cloud fuel history found.");
                    return;
                }

                if (!valid(data.fuel_logs)) {
                    throw new Error("Invalid cloud fuel history");
                }

                if (action === "restore" &&
                    !window.confirm(
                    "Replace local fuel history with " +
                    data.fuel_logs.length + " cloud records?"
                )) {
                    status("Restore cancelled.");
                    return;
                }

                if (!current()) return;

                localStorage.setItem(
                    "gasgoFuelRestoreBackupV1:" + uid,
                    JSON.stringify(snapshot())
                );

                const logs = JSON.parse(
                    JSON.stringify(data.fuel_logs)
                );

                applyingCloud = true;

                try {
                    storeAccount(logs);
                    applyLogs(logs);

                    writeMeta(uid, {
                        revision: data.revision,
                        dirty: false
                    });

                } finally {
                    applyingCloud = false;
                }

                status(action === "check"
                    ? "Cloud fuel history restored automatically."
                    : "Cloud fuel history restored.");
            }

        } catch (error) {
            if (current()) {
                console.error("Cloud Fuel Log:", error);
                status("Cloud operation failed. Check connection.");
            }
        } finally {
            busy = false;
            render();
        }
    }

    const originalDashboard = App.renderDashboard;

    App.renderDashboard = function(...args) {
        const result = originalDashboard.apply(this, args);
        render();
        return result;
    };

    window.GasGoCloudFuel = {
        connect(db, session) {
            const next = session?.user?.id || null;

            const accountChanged = next !== userId;

            if (accountChanged) {
                generation++;
                clearTimeout(syncTimer);
            }

            try {
                switchAccount(next);

                client = db;
                userId = next;

                render();

                status(userId
                    ? "Cloud fuel history ready."
                    : "Sign in to use cloud storage.");

                if (userId && accountChanged) {
                    queueSync(700);
                }

            } catch (error) {
                client = null;
                userId = null;

                console.error("Fuel account switch:", error);

                render();
                status("Unable to switch fuel account.");
            }
        }
    };

    document.addEventListener(
        "DOMContentLoaded", render
    );

})();
