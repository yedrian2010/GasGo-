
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

    const originalSave = App.saveStorage;

    App.saveStorage = function(key, value) {
        const result = originalSave.apply(this, arguments);

        if (result && key === storageKey) {
            try {
                storeAccount(value);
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
                    Back up and restore your fuel history.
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

            list.before(panel);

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

            if (action === "backup") {
                const logs = snapshot();

                if (!valid(logs)) {
                    throw new Error("Invalid local fuel history");
                }

                if (!window.confirm(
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

                status("Fuel history backed up successfully.");
            }

            if (action === "restore") {
                if (!data) {
                    status("No cloud fuel history found.");
                    return;
                }

                if (!valid(data.fuel_logs)) {
                    throw new Error("Invalid cloud fuel history");
                }

                if (!window.confirm(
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

                storeAccount(logs);
                applyLogs(logs);

                status("Cloud fuel history restored.");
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

            if (next !== userId) generation++;

            try {
                switchAccount(next);

                client = db;
                userId = next;

                render();

                status(userId
                    ? "Cloud fuel history ready."
                    : "Sign in to use cloud storage.");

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
