
/* GASGO CLOUD DIAGNOSTICS V2 */

(() => {
    "use strict";

    const App = window.GasGoApp;
    const KEY = "gasgoOBDHistoryV1";
    const ownerKey = "gasgoDiagnosticsOwnerV1";

    let owner = localStorage.getItem(ownerKey) || "guest";
    let client = null;
    let userId = null;
    let generation = 0;
    let busy = false;
    let message = "";
    let blocked = false;
    let syncTimer = null;

    const metaKey = uid =>
        "gasgoDiagnosticsSyncMetaV2:" + uid;

    function readMeta(uid) {
        try {
            return JSON.parse(
                localStorage.getItem(metaKey(uid))
            ) || {revision: null, dirty: false};
        } catch {
            return {revision: null, dirty: false};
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

        if (blocked || !userId ||
            owner !== userId) return;

        const uid = userId;
        const token = generation;

        syncTimer = setTimeout(() => {
            if (blocked ||
                uid !== userId ||
                token !== generation ||
                owner !== uid) return;

            if (!navigator.onLine) {
                status("Offline. Diagnostics available locally.");
                return;
            }

            if (busy) {
                queueSync();
                return;
            }

            run(readMeta(uid).dirty ? "auto" : "check");
        }, delay);
    }

    function markDirty() {
        if (blocked || !userId ||
            owner !== userId) return;

        const meta = readMeta(userId);

        writeMeta(userId, {
            ...meta,
            dirty: true
        });

        status(navigator.onLine
            ? "Diagnostic changes pending..."
            : "Offline. Diagnostic changes saved locally.");

        queueSync();
    }

    window.addEventListener("online", () => {
        queueSync(500);
    });

    window.addEventListener("offline", () => {
        status("Offline. Diagnostics available locally.");
    });

    const accountKey = id =>
        "gasgoAccountDiagnosticsV1:" + id;

    function valid(records) {
        return Array.isArray(records) &&
            records.every(r =>
                r &&
                typeof r.id === "string" &&
                typeof r.vehicleId === "string" &&
                typeof r.vehicleName === "string" &&
                typeof r.code === "string" &&
                /^[PCBU][0-3][0-9A-F]{3}$/.test(r.code) &&
                typeof r.description === "string" &&
                typeof r.priority === "string" &&
                ["active","inspection","resolved"]
                    .includes(r.status) &&
                typeof r.detectedAt === "string" &&
                Number.isFinite(Date.parse(r.detectedAt)) &&
                typeof r.updatedAt === "string" &&
                Number.isFinite(Date.parse(r.updatedAt)) &&
                (r.resolvedAt === null ||
                    (typeof r.resolvedAt === "string" &&
                    Number.isFinite(Date.parse(r.resolvedAt))))
            ) &&
            new Set(records.map(r => r.id)).size
                === records.length;
    }

    function snapshot() {
        const records = JSON.parse(
            localStorage.getItem(KEY) || "[]"
        );

        if (!valid(records)) {
            throw new Error("Invalid diagnostic history.");
        }

        return records;
    }

    function status(text) {
        message = text;

        const el = document.getElementById(
            "gasgoCloudDiagnosticsStatus"
        );

        if (el) el.textContent = text;
    }

    function persist(records, target = owner) {
        if (!valid(records)) {
            throw new Error("Invalid diagnostic history.");
        }

        const value = JSON.stringify(records);

        const changes = [
            [KEY, value],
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
    }

    function saveLocal(records) {
        if (blocked) return false;

        try {
            markDirty();
            persist(records);
            return true;
        } catch (error) {
            console.error(
                "Diagnostic account storage:",
                error
            );

            status("Diagnostic storage failed.");
            return false;
        }
    }

    function switchAccount(next) {
        const target = next || "guest";

        if (target === owner) return;

        localStorage.setItem(
            accountKey(owner),
            JSON.stringify(snapshot())
        );

        const raw = localStorage.getItem(
            accountKey(target)
        );

        const records = raw
            ? JSON.parse(raw)
            : [];

        persist(records, target);
    }

    function refresh() {
        App.renderGarageList();
    }

    function render() {
        const list = document.getElementById(
            "gasgo-garage-list"
        );

        if (!list) return;

        let panel = document.getElementById(
            "gasgoCloudDiagnosticsPanel"
        );

        if (!panel) {
            panel = document.createElement("section");
            panel.id = "gasgoCloudDiagnosticsPanel";

            panel.style.cssText =
                "margin:16px 0;padding:16px;" +
                "border:1px solid rgba(128,128,128,.3);" +
                "border-radius:16px;";

            panel.innerHTML = `
                <h3>Cloud Diagnostics</h3>

                <p class="muted">
                    Automatically sync and restore your
                    vehicle diagnostic history.
                </p>

                <p id="gasgoCloudDiagnosticsStatus"
                   class="muted mt-10"
                   role="status"></p>

                <button type="button"
                    data-action="backup"
                    class="primary full-button mt-10">
                    Back Up Diagnostics
                </button>

                <button type="button"
                    data-action="restore"
                    class="secondary full-button mt-10">
                    Restore Diagnostics
                </button>
            `;

            const maintenance = document.getElementById(
                "gasgoCloudMaintenancePanel"
            );

            document.getElementById("settings-cloud-diagnostics").append(panel);

            panel.querySelectorAll("button")
                .forEach(button => {
                    button.onclick = () =>
                        run(button.dataset.action);
                });
        }

        panel.querySelectorAll("button")
            .forEach(button => {
                button.disabled =
                    !userId || busy || blocked;

                button.style.opacity =
                    button.disabled ? ".5" : "1";
            });

        status(message || (
            userId
                ? "Cloud diagnostics ready."
                : "Sign in to use cloud storage."
        ));
    }

    async function run(action) {
        if (busy || blocked || !client ||
            !userId || owner !== userId) return;

        if (!navigator.onLine) {
            status("Offline. Diagnostics available locally.");
            return;
        }

        const uid = userId;
        const token = generation;
        const db = client;

        const current = () =>
            uid === userId &&
            owner === uid &&
            token === generation &&
            !blocked;

        busy = true;
        render();

        try {
            const initial = JSON.stringify(snapshot());

            status("Connecting to Cloud Diagnostics...");

            const {data, error} = await db
                .from("gasgo_diagnostics")
                .select("diagnostics,revision,updated_at")
                .eq("user_id", uid)
                .maybeSingle();

            if (!current()) return;
            if (error) throw error;

            const meta = readMeta(uid);

            if (action === "check") {
                if (meta.dirty ||
                    JSON.stringify(snapshot()) !== initial) {
                    status("Local diagnostic changes protected.");
                    return;
                }

                if (!data) {
                    status("No cloud diagnostics found.");
                    return;
                }

                if (!valid(data.diagnostics)) {
                    throw new Error("Invalid cloud diagnostic history.");
                }

                const remoteRevision = Number(data.revision);

                if (meta.revision !== null) {
                    const localRevision = Number(meta.revision);

                    if (remoteRevision === localRevision) {
                        status("Diagnostics synchronized.");
                        return;
                    }

                    if (remoteRevision < localRevision) {
                        status("Diagnostics cloud conflict. Restore or back up manually.");
                        return;
                    }
                } else if (snapshot().length > 0) {
                    status("Existing local diagnostics. Restore or back up manually.");
                    return;
                }
            }

            if (action === "backup" || action === "auto") {
                const diagnostics = snapshot();

                if (action === "auto") {
                    if (!meta.dirty) return;

                    if (
                        (data && (
                            meta.revision === null ||
                            Number(data.revision) !==
                            Number(meta.revision)
                        )) ||
                        (!data && meta.revision !== null)
                    ) {
                        status("Diagnostics cloud conflict. Restore or back up manually.");
                        return;
                    }
                }

                if (action === "backup" && !window.confirm(
                    "Back up your diagnostic history?" +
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
                        .from("gasgo_diagnostics")
                        .update({
                            diagnostics,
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
                        .from("gasgo_diagnostics")
                        .insert({
                            user_id: uid,
                            diagnostics,
                            revision: 1
                        })
                        .select("revision")
                        .single();
                }

                if (!current()) return;
                if (result.error) throw result.error;

                const changed =
                    JSON.stringify(snapshot()) !==
                    JSON.stringify(diagnostics);

                writeMeta(uid, {
                    revision: Number(result.data.revision),
                    dirty: changed
                });

                status(changed
                    ? "Backup saved. New local changes remain."
                    : action === "auto"
                        ? "Diagnostics synchronized."
                        : "Diagnostics backed up successfully.");

                if (changed) queueSync();
            }

            if (action === "restore" || action === "check") {
                if (!data) {
                    status("No cloud diagnostics found.");
                    return;
                }

                if (!valid(data.diagnostics)) {
                    throw new Error(
                        "Invalid cloud diagnostic history."
                    );
                }

                if (JSON.stringify(snapshot()) !== initial) {
                    status("Local changes detected. Try again.");
                    return;
                }

                if (action === "check" && readMeta(uid).dirty) {
                    status("Local diagnostic changes protected.");
                    return;
                }

                if (action === "restore" && !window.confirm(
                    "Restore your cloud diagnostics? " +
                    "This replaces your local diagnostic history."
                )) {
                    status("Restore cancelled.");
                    return;
                }

                if (!current()) return;

                if (JSON.stringify(snapshot()) !== initial) {
                    status("Local changes detected. Try again.");
                    return;
                }

                localStorage.setItem(
                    "gasgoDiagnosticsRestoreBackupV1:" + uid,
                    JSON.stringify(snapshot())
                );

                persist(data.diagnostics);

                writeMeta(uid, {
                    revision: Number(data.revision),
                    dirty: false
                });

                refresh();

                status(action === "check"
                    ? "Cloud diagnostics restored automatically."
                    : "Cloud diagnostics restored.");
            }

        } catch (error) {
            if (current()) {
                console.error(
                    "Cloud Diagnostics:",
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

    window.GasGoCloudDiagnostics = {
        saveLocal,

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
                blocked = false;

                status(userId
                    ? "Cloud diagnostics ready."
                    : "Sign in to use cloud storage.");

                refresh();

                if (userId && accountChanged) {
                    queueSync(700);
                }

            } catch (error) {
                clearTimeout(syncTimer);
                generation++;
                client = null;
                userId = null;
                blocked = true;

                console.error(
                    "Diagnostic account switch:",
                    error
                );

                status("Unable to switch diagnostic account.");
                render();
            }
        }
    };

    document.addEventListener(
        "DOMContentLoaded", render
    );

})();
