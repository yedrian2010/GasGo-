
/* GASGO CLOUD MAINTENANCE V1 */

(() => {
    "use strict";

    const App = window.GasGoApp;
    const storageKey = App.STORAGE.maintenance;
    const ownerKey = "gasgoMaintenanceOwnerV1";

    let owner = localStorage.getItem(ownerKey) || "guest";
    let client = null;
    let userId = null;
    let generation = 0;
    let busy = false;
    let message = "";

    const empty = () => ({
        records: [],
        odometers: {}
    });

    const accountKey = id =>
        "gasgoAccountMaintenanceV1:" + id;

    const clone = value =>
        JSON.parse(JSON.stringify(value));

    const snapshot = () =>
        clone(App.state.maintenance || empty());

    function valid(data) {
        return data &&
            Array.isArray(data.records) &&
            data.odometers &&
            typeof data.odometers === "object" &&
            !Array.isArray(data.odometers) &&
            data.records.every(r =>
                r &&
                typeof r.id === "string" &&
                typeof r.vehicleId === "string" &&
                typeof r.date === "string"
            ) &&
            new Set(data.records.map(r => r.id)).size
                === data.records.length &&
            Object.values(data.odometers).every(v =>
                Number.isInteger(v) && v >= 0
            );
    }

    function status(text) {
        message = text;

        const el = document.getElementById(
            "gasgoCloudMaintenanceStatus"
        );

        if (el) el.textContent = text;
    }

    function storeAccount(data = snapshot()) {
        if (!valid(data)) {
            throw new Error("Invalid maintenance data.");
        }

        localStorage.setItem(
            accountKey(owner),
            JSON.stringify(data)
        );
    }

    function closeDialogs() {
        [
            "maintenanceDialog",
            "maintenanceFormDialog",
            "maintenanceRemoveDialog"
        ].forEach(id =>
            document.getElementById(id)?.remove()
        );
    }

    function applyData(data, target = owner) {
        if (!valid(data)) {
            throw new Error("Invalid maintenance data.");
        }

        const value = JSON.stringify(data);

        const changes = [
            [storageKey, value],
            [accountKey(target), value],
            [ownerKey, target]
        ];

        const previous = changes.map(([key]) =>
            [key, localStorage.getItem(key)]
        );

        try {
            changes.forEach(([key, val]) =>
                localStorage.setItem(key, val)
            );
        } catch (error) {
            previous.forEach(([key, val]) => {
                if (val === null) {
                    localStorage.removeItem(key);
                } else {
                    localStorage.setItem(key, val);
                }
            });

            throw error;
        }

        owner = target;
        App.state.maintenance = clone(data);

        closeDialogs();
        App.renderGarageList();
    }

    function switchAccount(next) {
        const target = next || "guest";

        if (target === owner) return;

        storeAccount();

        const raw = localStorage.getItem(
            accountKey(target)
        );

        const data = raw
            ? JSON.parse(raw)
            : empty();

        applyData(data, target);
    }

    const originalSave = App.saveMaintenance;

    App.saveMaintenance = function (...args) {
        const result = originalSave.apply(this, args);

        if (result) {
            try {
                storeAccount();
            } catch (error) {
                console.error(
                    "Maintenance account storage:",
                    error
                );

                status("Account storage failed.");
            }
        }

        return result;
    };

    function render() {
        const list = document.getElementById(
            "gasgo-garage-list"
        );

        if (!list) return;

        let panel = document.getElementById(
            "gasgoCloudMaintenancePanel"
        );

        if (!panel) {
            panel = document.createElement("section");

            panel.id = "gasgoCloudMaintenancePanel";

            panel.style.cssText =
                "margin:16px 0;padding:16px;" +
                "border:1px solid rgba(128,128,128,.3);" +
                "border-radius:16px;";

            panel.innerHTML = `
                <h3>Cloud Maintenance</h3>

                <p class="muted">
                    Back up and restore your service
                    history and mileage.
                </p>

                <p id="gasgoCloudMaintenanceStatus"
                   class="muted mt-10"
                   role="status"></p>

                <button type="button"
                    data-action="backup"
                    class="primary full-button mt-10">
                    Back Up Maintenance
                </button>

                <button type="button"
                    data-action="restore"
                    class="secondary full-button mt-10">
                    Restore Maintenance
                </button>
            `;

            list.after(panel);

            panel.querySelectorAll("button")
                .forEach(button => {
                    button.onclick = () =>
                        run(button.dataset.action);
                });
        }

        panel.querySelectorAll("button")
            .forEach(button => {
                button.disabled =
                    !userId || busy;

                button.style.opacity =
                    button.disabled ? ".5" : "1";
            });

        status(message || (
            userId
                ? "Cloud maintenance ready."
                : "Sign in to use cloud storage."
        ));
    }

    async function run(action) {
        if (busy || !client || !userId ||
            owner !== userId) return;

        if (!navigator.onLine) {
            status("Offline. Maintenance available locally.");
            return;
        }

        const uid = userId;
        const token = generation;
        const db = client;

        const current = () =>
            uid === userId &&
            owner === uid &&
            token === generation;

        const initial = JSON.stringify(snapshot());

        busy = true;
        render();

        try {
            status("Connecting to Cloud Maintenance...");

            const {data, error} = await db
                .from("gasgo_maintenance")
                .select("maintenance,revision,updated_at")
                .eq("user_id", uid)
                .maybeSingle();

            if (!current()) return;
            if (error) throw error;

            if (action === "backup") {
                const maintenance = snapshot();

                if (!valid(maintenance)) {
                    throw new Error(
                        "Invalid local maintenance."
                    );
                }

                if (!window.confirm(
                    "Back up your maintenance history " +
                    "and mileage?" +
                    (data
                        ? " This replaces your previous cloud backup."
                        : "")
                )) {
                    status("Backup cancelled.");
                    return;
                }

                if (!current()) return;

                let result;

                if (data) {
                    result = await db
                        .from("gasgo_maintenance")
                        .update({
                            maintenance,
                            revision:
                                Number(data.revision) + 1,
                            updated_at:
                                new Date().toISOString()
                        })
                        .eq("user_id", uid)
                        .eq("revision", data.revision)
                        .select("revision")
                        .single();
                } else {
                    result = await db
                        .from("gasgo_maintenance")
                        .insert({
                            user_id: uid,
                            maintenance,
                            revision: 1
                        })
                        .select("revision")
                        .single();
                }

                if (!current()) return;
                if (result.error) throw result.error;

                status(
                    JSON.stringify(snapshot()) ===
                    JSON.stringify(maintenance)
                        ? "Maintenance backed up successfully."
                        : "Backup saved. New local changes remain."
                );
            }

            if (action === "restore") {
                if (!data) {
                    status("No cloud maintenance found.");
                    return;
                }

                if (!valid(data.maintenance)) {
                    throw new Error(
                        "Invalid cloud maintenance."
                    );
                }

                if (JSON.stringify(snapshot()) !== initial) {
                    status("Local changes detected. Try again.");
                    return;
                }

                if (!window.confirm(
                    "Restore your cloud maintenance? " +
                    "This replaces local service history and mileage."
                )) {
                    status("Restore cancelled.");
                    return;
                }

                if (!current()) return;

                localStorage.setItem(
                    "gasgoMaintenanceRestoreBackupV1:" + uid,
                    JSON.stringify(snapshot())
                );

                applyData(data.maintenance);

                status("Cloud maintenance restored.");
            }

        } catch (error) {
            if (current()) {
                console.error(
                    "Cloud Maintenance:",
                    error
                );

                status(
                    "Cloud operation failed: " +
                    (error.message || "Try again.")
                );
            }

        } finally {
            busy = false;
            render();
        }
    }

    const originalRender = App.renderGarageList;

    App.renderGarageList = function (...args) {
        const result =
            originalRender.apply(this, args);

        render();

        return result;
    };

    window.GasGoCloudMaintenance = {
        connect(db, session) {
            const next = session?.user?.id || null;

            if (next !== userId) {
                generation++;
            }

            try {
                switchAccount(next);

                client = db;
                userId = next;

                status(userId
                    ? "Cloud maintenance ready."
                    : "Sign in to use cloud storage.");

                render();

            } catch (error) {
                client = null;
                userId = null;

                console.error(
                    "Maintenance account switch:",
                    error
                );

                status("Unable to switch maintenance account.");
                render();
            }
        }
    };

    document.addEventListener(
        "DOMContentLoaded", render
    );

})();
