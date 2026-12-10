
/* GASGO CLOUD GARAGE V1 */

(() => {
    "use strict";

    const App = window.GasGoApp;

    let client = null;
    let userId = null;
    let busy = false;
    let generation = 0;

    /* GASGO AUTO RESTORE V2 */

    let restoreTimer = null;
    let applyingCloudGarage = false;

    function queueCloudCheck(delay = 500) {
        clearTimeout(restoreTimer);

        if (!userId || owner !== userId) return;

        const uid = userId;
        const token = generation;

        restoreTimer = setTimeout(() => {
            if (uid !== userId ||
                token !== generation ||
                owner !== uid) return;

            if (!navigator.onLine) {
                status("Offline. Garage available locally.");
                return;
            }

            if (busy) {
                queueCloudCheck(1000);
                return;
            }

            run("check");
        }, delay);
    }

    function status(message) {
        const el = document.getElementById(
            "gasgoCloudStatus"
        );
        if (el) el.textContent = message;
    }

    function valid(g) {
        return g &&
            g.version === 1 &&
            Array.isArray(g.vehicles) &&
            g.vehicles.every(v =>
                v && typeof v.id === "string"
            ) &&
            new Set(g.vehicles.map(v => v.id)).size
                === g.vehicles.length &&
            (
                g.vehicles.length === 0
                    ? g.activeVehicleId == null
                    : g.vehicles.some(v =>
                        v.id === g.activeVehicleId
                    )
            );
    }

    function snapshot() {
        return JSON.parse(
            JSON.stringify(App.state.garage)
        );
    }

    async function run(action) {
        if (busy || !client || !userId ||
            owner !== userId) return;

        const uid = userId;
        const token = generation;
        const db = client;

        const current = () =>
            uid === userId &&
            token === generation;

        const initialGarage = JSON.stringify(snapshot());

        busy = true;
        render();

        try {
            status("Connecting to Cloud Garage...");

            const {data, error} = await db
                .from("gasgo_garages")
                .select("garage,revision,updated_at")
                .eq("user_id", uid)
                .maybeSingle();

            if (!current()) return;
            if (error) throw error;

            if (action === "backup" ||
                action === "auto") {

                const automatic = action === "auto";
                const meta = syncMeta(uid);

                if (automatic && owner !== uid) return;

                if (automatic && data &&
                    String(meta.revision) !==
                    String(data.revision)) {
                    status("Cloud conflict. Restore or back up manually.");
                    return;
                }

                if (automatic && !data &&
                    meta.revision != null) {
                    status("Cloud backup missing. Sync paused.");
                    return;
                }
                const garage = snapshot();

                if (!valid(garage)) {
                    throw new Error(
                        "Invalid local garage."
                    );
                }

                if (!automatic && !window.confirm(
                    "Save this device's garage to your account?" +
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
                        .from("gasgo_garages")
                        .update({
                            garage,
                            revision: Number(data.revision) + 1,
                            updated_at: new Date().toISOString()
                        })
                        .eq("user_id", uid)
                        .eq("revision", data.revision)
                        .select("revision")
                        .single();
                } else {
                    result = await db
                        .from("gasgo_garages")
                        .insert({
                            user_id: uid,
                            garage,
                            revision: 1
                        })
                        .select("revision")
                        .single();
                }

                if (!current()) return;
                if (result.error) throw result.error;

                const changed =
                    JSON.stringify(snapshot()) !==
                    JSON.stringify(garage);

                saveSyncMeta(uid, {
                    revision: result.data.revision,
                    dirty: changed
                });

                status(automatic
                    ? "Garage synchronized."
                    : "Garage backed up successfully.");

                if (changed) queueAutoSync();
            }

            if (action === "check") {
                const meta = syncMeta(uid);
                const local = snapshot();

                if (meta.dirty ||
                    JSON.stringify(local) !== initialGarage) {
                    if (meta.dirty) {
                        queueAutoSync();
                    }
                    status("Local changes protected.");
                    return;
                }

                if (!data) {
                    if (meta.revision != null) {
                        status("Cloud backup missing. Local garage protected.");
                    } else {
                        status("No cloud backup. Local garage available.");
                    }
                    return;
                }

                if (!valid(data.garage)) {
                    status("Invalid cloud garage. Local data protected.");
                    return;
                }

                if (meta.revision != null &&
                    Number(data.revision) <
                    Number(meta.revision)) {
                    status("Cloud revision is older. Local garage protected.");
                    return;
                }

                if (String(meta.revision) ===
                    String(data.revision)) {
                    status("Garage synchronized.");
                    return;
                }

                if (meta.revision == null &&
                    (local.vehicles.length > 0 ||
                     Number(local.purchasedSlots || 0) > 0)) {
                    status("Existing local garage. Restore or back up manually.");
                    return;
                }
            }

            if (action === "restore" ||
                action === "check") {
                if (!data) {
                    status("No cloud backup found.");
                    return;
                }

                if (!valid(data.garage)) {
                    throw new Error(
                        "Invalid cloud garage."
                    );
                }

                if (action === "restore" &&
                    !window.confirm(
                    "Restore your cloud garage? " +
                    "This replaces the vehicles on this device."
                )) {
                    status("Restore cancelled.");
                    return;
                }

                if (!current()) return;

                const previous = snapshot();
                const previousVehicle =
                    App.state.vehicle;

                const restored = JSON.parse(
                    JSON.stringify(data.garage)
                );

                restored.purchasedSlots = Math.max(
                    0,
                    Math.floor(
                        Number(restored.purchasedSlots) || 0
                    )
                );

                const active = restored.vehicles.find(
                    v => v.id === restored.activeVehicleId
                );

                const vehicle = active
                    ? {...App.DEFAULT_VEHICLE, ...active}
                    : {...App.DEFAULT_VEHICLE};

                localStorage.setItem(
                    "gasgoGarageRestoreBackupV1:" + uid,
                    JSON.stringify({
                        garage: previous,
                        vehicle: previousVehicle
                    })
                );

                const oldGarage = localStorage.getItem(
                    App.STORAGE.garage
                );
                const oldVehicle = localStorage.getItem(
                    App.STORAGE.vehicle
                );

                try {
                    localStorage.setItem(
                        App.STORAGE.garage,
                        JSON.stringify(restored)
                    );

                    localStorage.setItem(
                        App.STORAGE.vehicle,
                        JSON.stringify(vehicle)
                    );
                } catch (error) {
                    for (const [key, value] of [
                        [App.STORAGE.garage, oldGarage],
                        [App.STORAGE.vehicle, oldVehicle]
                    ]) {
                        if (value === null) {
                            localStorage.removeItem(key);
                        } else {
                            localStorage.setItem(key, value);
                        }
                    }
                    throw error;
                }

                applyingCloudGarage = true;

                try {
                    App.state.garage = restored;
                    App.state.vehicle = vehicle;

                    App.refreshVehicleUI();
                    App.syncEnergyFilterToVehicle();
                    App.applyStationFilters();
                    App.renderDashboard();
                } finally {
                    applyingCloudGarage = false;
                }

                storeAccount();
                saveSyncMeta(uid, {
                    revision: data.revision,
                    dirty: false
                });

                status(action === "check"
                    ? "Cloud garage restored automatically."
                    : "Cloud garage restored.");
            }

        } catch (error) {
            if (current()) {
                console.error("Cloud Garage:", error);
                status(
                    "Cloud Garage error: " +
                    (error.message || "Try again.")
                );
            }
        } finally {
            busy = false;
            render();
        }
    }

    function render() {
        const panel = document.getElementById(
            "gasgo-garage-list"
        );

        if (!panel) return;

        let card = document.getElementById(
            "gasgoCloudGarageCard"
        );

        if (!card) {
            card = document.createElement("section");
            card.id = "gasgoCloudGarageCard";
            card.style.cssText =
                "margin:16px 0;padding:16px;" +
                "border:1px solid #22a66b;" +
                "border-radius:16px;";

            card.innerHTML = `
                <h3>Cloud Garage</h3>
                <p id="gasgoCloudStatus"
                   class="muted"
                   aria-live="polite">
                </p>
                <button type="button"
                    id="gasgoCloudBackup"
                    class="primary full-button mt-10">
                    Back Up Garage
                </button>
                <button type="button"
                    id="gasgoCloudRestore"
                    class="secondary full-button mt-10">
                    Restore Cloud Garage
                </button>
            `;

            document.getElementById("settings-cloud-garage").append(card);

            card.querySelector(
                "#gasgoCloudBackup"
            ).onclick = () => run("backup");

            card.querySelector(
                "#gasgoCloudRestore"
            ).onclick = () => run("restore");
        }

        card.querySelectorAll("button").forEach(
            button => {
                button.disabled = !userId || busy;
            }
        );

        const el = card.querySelector(
            "#gasgoCloudStatus"
        );

        if (!userId) {
            el.textContent =
                "Sign in to use Cloud Garage.";
        } else if (!el.textContent.trim() ||
            el.textContent.includes("Sign in")) {
            el.textContent =
                "Connected. Back up or restore your vehicles.";
        }
    }

    const original = App.renderGarageList;

    App.renderGarageList = function (...args) {
        const result = original.apply(this, args);
        render();
        return result;
    };


    /* GASGO CLOUD GARAGE V2 - ACCOUNT STORAGE */

    const emptyGarage = () => ({
        version: 1,
        activeVehicleId: null,
        vehicles: [],
        purchasedSlots: 0
    });

    const accountKey = id =>
        "gasgoAccountGarageV2:" + (id || "guest");

    let owner = localStorage.getItem(
        "gasgoGarageOwnerV2"
    ) || "guest";

    function storeAccount() {
        localStorage.setItem(
            accountKey(owner),
            JSON.stringify(snapshot())
        );
    }

    function switchAccount(next) {
        const target = next || "guest";

        if (target === owner) return;

        storeAccount();

        const raw = localStorage.getItem(
            accountKey(target)
        );

        const saved = raw
            ? JSON.parse(raw)
            : emptyGarage();

        if (!valid(saved)) {
            throw new Error(
                "Invalid account garage."
            );
        }

        const active = saved.vehicles.find(
            v => v.id === saved.activeVehicleId
        );

        const vehicle = active
            ? {...App.DEFAULT_VEHICLE, ...active}
            : {...App.DEFAULT_VEHICLE};

        localStorage.setItem(
            App.STORAGE.garage,
            JSON.stringify(saved)
        );

        localStorage.setItem(
            App.STORAGE.vehicle,
            JSON.stringify(vehicle)
        );

        owner = target;

        localStorage.setItem(
            "gasgoGarageOwnerV2",
            owner
        );

        App.state.garage = saved;
        App.state.vehicle = vehicle;

        App.refreshVehicleUI();
        App.syncEnergyFilterToVehicle();
        App.applyStationFilters();
        App.renderDashboard();
    }

    const accountOriginalSave = App.saveGarage;

    App.saveGarage = function (...args) {
        const result = accountOriginalSave.apply(
            this, args
        );

        if (result) {
            storeAccount();
            if (!applyingCloudGarage) {
                markGarageDirty();
            }
        }

        return result;
    };


    /* GASGO AUTO SYNC V2 */

    let autoTimer = null;

    const syncKey = uid =>
        "gasgoGarageAutoSyncV2:" + uid;

    function syncMeta(uid) {
        try {
            return JSON.parse(
                localStorage.getItem(syncKey(uid))
            ) || {};
        } catch {
            return {};
        }
    }

    function saveSyncMeta(uid, meta) {
        localStorage.setItem(
            syncKey(uid),
            JSON.stringify(meta)
        );
    }

    function queueAutoSync(delay = 1500) {
        clearTimeout(autoTimer);

        if (!userId || owner !== userId) return;

        autoTimer = setTimeout(() => {
            if (!userId || owner !== userId) return;

            if (!syncMeta(userId).dirty) return;

            if (!navigator.onLine) {
                status("Offline. Changes saved locally.");
                return;
            }

            if (busy) {
                queueAutoSync(1000);
                return;
            }

            run("auto");
        }, delay);
    }

    function markGarageDirty() {
        if (!userId || owner !== userId) return;

        saveSyncMeta(userId, {
            ...syncMeta(userId),
            dirty: true
        });

        status("Changes pending sync.");
        queueAutoSync();
    }

    window.addEventListener("online", () => {
        queueCloudCheck(500);
    });

    window.addEventListener("offline", () => {
        if (userId) {
            status("Offline. Garage saved locally.");
        }
    });


    window.GasGoCloudGarage = {
        connect(db, session) {
            const next = session?.user?.id || null;

            const accountChanged = next !== userId;

            if (accountChanged) {
                clearTimeout(restoreTimer);
                clearTimeout(autoTimer);
                generation++;
                status("");
            }


            try {
                switchAccount(next);
            } catch (error) {
                console.error(
                    "Garage account switch:", error
                );
                client = null;
                userId = null;
                render();
                status("Unable to switch garage account.");
                return;
            }

            client = db;
            userId = next;

            render();

            if (userId && accountChanged) {
                queueCloudCheck();
            }
        }
    };

})();
