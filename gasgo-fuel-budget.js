
/* GASGO FUEL BUDGET V1 */

(() => {
    "use strict";

    const App = window.GasGoApp;
    const $ = id => document.getElementById(id);

    const PREFIX = "gasgoFuelBudgetV1:";
    const money = cents => "$" + (cents / 100).toFixed(2);

    let owner = "guest";
    let storageError = false;

    function key() {
        return PREFIX + owner;
    }

    function read() {
        try {
            const data = JSON.parse(
                localStorage.getItem(key()) || "{}"
            );

            if (!data || typeof data !== "object" ||
                Array.isArray(data)) {
                throw new Error("Invalid budget data.");
            }

            storageError = false;
            return data;

        } catch (error) {
            storageError = true;
            console.error("Fuel Budget:", error);
            return {};
        }
    }

    function validLimit(value) {
        return Number.isInteger(value) &&
            value >= 0 &&
            value <= 10000000;
    }


    /* GASGO FUEL BUDGET V2 */

    let db = null;
    let generation = 0;
    let syncTimer = null;
    let busy = false;
    let cloudMessage = "Sign in to synchronize budgets.";

    const metaKey = uid =>
        "gasgoFuelBudgetSyncMetaV2:" + uid;

    function validBudgets(data) {
        return data &&
            typeof data === "object" &&
            !Array.isArray(data) &&
            Object.entries(data).every(([id, budget]) =>
                id.length > 0 &&
                !["__proto__", "constructor", "prototype"]
                    .includes(id) &&
                budget &&
                typeof budget === "object" &&
                !Array.isArray(budget) &&
                validLimit(budget.weekly) &&
                validLimit(budget.monthly)
            );
    }

    function snapshot() {
        const data = read();

        if (storageError || !validBudgets(data)) {
            throw new Error("Invalid local budgets.");
        }

        return data;
    }

    function readMeta(uid) {
        const data = JSON.parse(
            localStorage.getItem(metaKey(uid)) || "{}"
        );

        return {
            revision: Number.isSafeInteger(data.revision)
                && data.revision > 0
                ? data.revision : null,

            dirty: data.dirty === true
        };
    }

    function writeMeta(uid, data) {
        localStorage.setItem(
            metaKey(uid),
            JSON.stringify(data)
        );
    }

    function setCloudStatus(message) {
        cloudMessage = message;

        const el = $("gasgoBudgetCloudStatus");

        if (el) el.textContent = message;
    }

    function queueSync(delay = 1500) {
        clearTimeout(syncTimer);

        if (owner === "guest" || !db) return;

        const uid = owner;
        const token = generation;

        if (!navigator.onLine) {
            setCloudStatus(
                "Offline. Budgets remain available locally."
            );
            return;
        }

        syncTimer = setTimeout(() => {
            if (uid !== owner ||
                token !== generation) return;

            if (busy) {
                queueSync();
                return;
            }

            try {
                runCloud(
                    readMeta(uid).dirty
                        ? "auto" : "check"
                );
            } catch (error) {
                setCloudStatus(
                    "Unable to read synchronization metadata."
                );
            }
        }, delay);
    }

    function markDirty() {
        if (owner === "guest") return;

        const meta = readMeta(owner);

        writeMeta(owner, {
            revision: meta.revision,
            dirty: true
        });

        setCloudStatus("Budget changes pending.");
        queueSync();
    }

    function saveLocalBudgets(data) {
        if (!validBudgets(data)) {
            throw new Error("Invalid budgets.");
        }

        const storageKey = key();
        const previous = localStorage.getItem(storageKey);

        try {
            localStorage.setItem(
                storageKey,
                JSON.stringify(data)
            );

            markDirty();

        } catch (error) {
            if (previous === null) {
                localStorage.removeItem(storageKey);
            } else {
                localStorage.setItem(storageKey, previous);
            }

            throw error;
        }
    }

    async function runCloud(action) {
        if (busy || owner === "guest" || !db) return;

        if (!navigator.onLine) {
            setCloudStatus(
                "Offline. Connect to synchronize budgets."
            );
            return;
        }

        const uid = owner;
        const token = generation;
        const client = db;

        const current = () =>
            uid === owner &&
            token === generation &&
            client === db;

        busy = true;
        setCloudStatus("Checking cloud budgets...");
        render();

        let retry = false;

        try {
            const initial = snapshot();
            const initialJSON = JSON.stringify(initial);

            const response = await client
                .from("gasgo_fuel_budgets")
                .select("budgets,revision,updated_at")
                .eq("user_id", uid)
                .maybeSingle();

            if (!current()) return;
            if (response.error) throw response.error;

            const remote = response.data;
            const meta = readMeta(uid);

            if (remote && (
                !validBudgets(remote.budgets) ||
                !Number.isSafeInteger(remote.revision) ||
                remote.revision < 1
            )) {
                throw new Error("Invalid cloud budgets.");
            }

            if (action === "check") {
                if (meta.dirty ||
                    JSON.stringify(snapshot()) !== initialJSON) {
                    setCloudStatus("Local changes pending.");
                    retry = true;
                    return;
                }

                if (!remote) {
                    setCloudStatus(
                        "No cloud backup. Use Backup Budgets."
                    );
                    return;
                }

                if (meta.revision === remote.revision) {
                    setCloudStatus("Budgets synchronized.");
                    return;
                }

                if (
                    meta.revision !== null &&
                    remote.revision < meta.revision
                ) {
                    setCloudStatus(
                        "Revision conflict. Choose backup or restore."
                    );
                    return;
                }

                if (
                    meta.revision === null &&
                    Object.keys(initial).length > 0
                ) {
                    setCloudStatus(
                        "Local and cloud budgets exist. Choose backup or restore."
                    );
                    return;
                }
            }

            if (action === "backup" || action === "auto") {
                if (action === "auto") {
                    if (!meta.dirty) return;

                    if (
                        (remote &&
                            remote.revision !== meta.revision) ||
                        (!remote && meta.revision !== null)
                    ) {
                        setCloudStatus(
                            "Revision conflict. Choose backup or restore."
                        );
                        return;
                    }
                } else {
                    if (!window.confirm(
                        "Replace cloud budgets with your local budgets?"
                    )) {
                        setCloudStatus("Backup canceled.");
                        return;
                    }
                }

                const data = snapshot();
                const dataJSON = JSON.stringify(data);

                const revision = remote
                    ? remote.revision + 1 : 1;

                const payload = {
                    budgets: data,
                    revision,
                    updated_at: new Date().toISOString()
                };

                let saved;

                if (remote) {
                    saved = await client
                        .from("gasgo_fuel_budgets")
                        .update(payload)
                        .eq("user_id", uid)
                        .eq("revision", remote.revision)
                        .select("revision")
                        .maybeSingle();
                } else {
                    saved = await client
                        .from("gasgo_fuel_budgets")
                        .insert({
                            user_id: uid,
                            ...payload
                        })
                        .select("revision")
                        .single();
                }

                if (!current()) return;

                if (saved.error) throw saved.error;

                if (!saved.data) {
                    setCloudStatus(
                        "Revision conflict. No data overwritten."
                    );
                    return;
                }

                const changed =
                    JSON.stringify(snapshot()) !== dataJSON;

                writeMeta(uid, {
                    revision: saved.data.revision,
                    dirty: changed
                });

                retry = changed;

                setCloudStatus(changed
                    ? "More budget changes pending."
                    : "Budgets synchronized.");

                return;
            }

            if (action === "restore" || action === "check") {
                if (!remote) {
                    setCloudStatus("No cloud backup found.");
                    return;
                }

                if (
                    JSON.stringify(snapshot()) !== initialJSON
                ) {
                    setCloudStatus(
                        "Local budgets changed. Restore canceled."
                    );
                    retry = readMeta(uid).dirty;
                    return;
                }

                if (action === "restore" &&
                    !window.confirm(
                        "Replace local budgets with cloud budgets?"
                    )) {
                    setCloudStatus("Restore canceled.");
                    return;
                }

                const oldData = localStorage.getItem(key());
                const oldMeta = localStorage.getItem(metaKey(uid));

                localStorage.setItem(
                    "gasgoBudgetRestoreBackupV2:" + uid,
                    initialJSON
                );

                try {
                    localStorage.setItem(
                        key(),
                        JSON.stringify(remote.budgets)
                    );

                    writeMeta(uid, {
                        revision: remote.revision,
                        dirty: false
                    });

                } catch (error) {
                    if (oldData === null) {
                        localStorage.removeItem(key());
                    } else {
                        localStorage.setItem(key(), oldData);
                    }

                    if (oldMeta === null) {
                        localStorage.removeItem(metaKey(uid));
                    } else {
                        localStorage.setItem(metaKey(uid), oldMeta);
                    }

                    throw error;
                }

                setCloudStatus(action === "check"
                    ? "Budgets restored automatically."
                    : "Cloud budgets restored.");
            }

        } catch (error) {
            if (current()) {
                console.error("Cloud Fuel Budget:", error);

                setCloudStatus(
                    "Cloud operation failed. Local budgets retained."
                );
            }

        } finally {
            if (current()) {
                busy = false;
                render();

                if (retry) queueSync();
            }
        }
    }

    window.addEventListener("online", () => {
        queueSync(500);
    });

    window.addEventListener("offline", () => {
        clearTimeout(syncTimer);

        setCloudStatus(
            "Offline. Budgets remain available locally."
        );
    });

    function scope() {
        return App.state.dashboardVehicleFilter || "all";
    }

    function localDate(date) {
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    }

    function validDate(value) {
        if (typeof value !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const date = new Date(value + "T00:00:00Z");

        return Number.isFinite(date.getTime()) &&
            date.toISOString().slice(0, 10) === value;
    }

    function periods(now = new Date()) {
        const today = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        const monday = new Date(today);
        const offset = (today.getDay() + 6) % 7;

        monday.setDate(today.getDate() - offset);

        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        const monthStart = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const monthEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        );

        return {
            today: localDate(today),
            weekStart: localDate(monday),
            weekEnd: localDate(sunday),
            monthStart: localDate(monthStart),
            monthEnd: localDate(monthEnd)
        };
    }

    function calculate(
        logs,
        selected = "all",
        now = new Date()
    ) {
        const dates = periods(now);

        let weekly = 0;
        let monthly = 0;

        for (const log of logs) {
            if (!log || !validDate(log.date)) continue;

            if (log.date > dates.today) continue;

            if (selected === "unassigned") {
                if (log.vehicleId) continue;
            } else if (
                selected !== "all" &&
                log.vehicleId !== selected
            ) {
                continue;
            }

            const total = Number(log.total);

            if (!Number.isFinite(total) ||
                total < 0 ||
                !Number.isSafeInteger(
                    Math.round(total * 100)
                )) continue;

            const cents = Math.round(total * 100);

            if (log.date >= dates.weekStart &&
                log.date <= dates.weekEnd) {
                weekly += cents;
            }

            if (log.date >= dates.monthStart &&
                log.date <= dates.monthEnd) {
                monthly += cents;
            }
        }

        return { weekly, monthly, ...dates };
    }

    function element(tag, text, css) {
        const el = document.createElement(tag);

        if (text !== undefined) {
            el.textContent = text;
        }

        if (css) el.style.cssText = css;

        return el;
    }

    function scopeName(selected) {
        if (selected === "all") return "All vehicles";

        if (selected === "unassigned") {
            return "Unassigned vehicle";
        }

        const vehicle = App.state.garage?.vehicles
            ?.find(v => v.id === selected);

        return vehicle
            ? App.getGarageVehicleName(vehicle)
            : "Previous vehicle";
    }

    function budgetCard(label, spent, limit, range) {
        const card = element(
            "div",
            undefined,
            "padding:14px;border-radius:14px;" +
            "border:1px solid rgba(128,128,128,.25);" +
            "margin-top:12px;"
        );

        card.append(
            element("strong", label),
            element(
                "p", range,
                "font-size:12px;opacity:.7;margin:6px 0;"
            ),
            element(
                "h3", money(spent),
                "font-size:25px;margin:8px 0;"
            )
        );

        if (!limit) {
            card.append(
                element(
                    "p",
                    "No budget configured.",
                    "opacity:.75;margin:6px 0;"
                )
            );

            return card;
        }

        const percent = spent / limit * 100;

        const color = percent >= 100
            ? "#dc2626"
            : percent >= 80
                ? "#d97706"
                : "#16a34a";

        card.append(
            element(
                "p",
                "of " + money(limit),
                "opacity:.75;margin:4px 0;"
            )
        );

        const track = element(
            "div",
            undefined,
            "height:8px;border-radius:20px;" +
            "background:rgba(128,128,128,.2);" +
            "overflow:hidden;margin:12px 0;"
        );

        const fill = element(
            "div",
            undefined,
            "height:100%;border-radius:20px;"
        );

        fill.style.width =
            Math.min(100, percent) + "%";

        fill.style.background = color;

        track.setAttribute("role", "progressbar");
        track.setAttribute("aria-label", label);
        track.setAttribute("aria-valuemin", "0");
        track.setAttribute("aria-valuemax", "100");
        track.setAttribute(
            "aria-valuenow",
            String(Math.min(100, Math.round(percent)))
        );

        track.append(fill);
        card.append(track);

        const balance = limit - spent;

        card.append(
            element(
                "p",
                money(Math.abs(balance)) +
                    (balance < 0
                        ? " over budget"
                        : " remaining") +
                    " · " +
                    Math.round(percent) +
                    "% used",
                "font-weight:600;margin:6px 0;"
            )
        );

        if (percent >= 100) {
            card.append(
                element(
                    "p",
                    percent > 100
                        ? "Budget exceeded."
                        : "Budget limit reached.",
                    "color:" + color +
                    ";font-size:13px;margin:6px 0;"
                )
            );
        } else if (percent >= 80) {
            card.append(
                element(
                    "p",
                    "You're approaching your fuel budget.",
                    "color:" + color +
                    ";font-size:13px;margin:6px 0;"
                )
            );
        }

        return card;
    }

    function parseLimit(raw) {
        const value = raw.trim();

        if (!value) return 0;

        if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) {
            throw new Error(
                "Enter a valid amount with up to two decimals."
            );
        }

        const cents = Math.round(Number(value) * 100);

        if (!validLimit(cents)) {
            throw new Error(
                "Budget must be between $0 and $100,000."
            );
        }

        return cents;
    }

    function openEditor(panel, selected, budget) {
        if ($("gasgoBudgetEditor")) return;

        const editor = element(
            "div",
            undefined,
            "margin-top:14px;padding:14px;" +
            "border-radius:12px;" +
            "border:1px solid rgba(128,128,128,.3);"
        );

        editor.id = "gasgoBudgetEditor";

        const editingOwner = owner;

        function input(labelText, id, value) {
            const label = element(
                "label",
                labelText,
                "display:block;margin:10px 0 5px;"
            );

            label.htmlFor = id;

            const field = document.createElement("input");

            field.id = id;
            field.type = "number";
            field.min = "0";
            field.max = "100000";
            field.step = "0.01";
            field.inputMode = "decimal";
            field.placeholder = "0.00";

            field.value = value
                ? (value / 100).toFixed(2)
                : "";

            field.style.cssText =
                "width:100%;box-sizing:border-box;";

            editor.append(label, field);

            return field;
        }

        const week = input(
            "Weekly budget ($)",
            "gasgoWeeklyBudget",
            budget.weekly
        );

        const month = input(
            "Monthly budget ($)",
            "gasgoMonthlyBudget",
            budget.monthly
        );

        editor.append(
            element(
                "p",
                "Leave blank or enter 0 to disable a limit.",
                "font-size:12px;opacity:.75;"
            )
        );

        const message = element("p", "");
        message.setAttribute("role", "status");

        const save = element("button", "Save Budgets");

        save.type = "button";
        save.className = "primary full-button mt-10";

        save.onclick = () => {
            try {
                if (owner !== editingOwner ||
                    scope() !== selected) {
                    render();
                    return;
                }

                const weekly = parseLimit(week.value);
                const monthly = parseLimit(month.value);

                const data = read();

                if (storageError) {
                    throw new Error(
                        "Unable to read existing budgets."
                    );
                }

                if (!weekly && !monthly) {
                    delete data[selected];
                } else {
                    data[selected] = { weekly, monthly };
                }

                saveLocalBudgets(data);

                render();

                App.toast?.("Fuel budgets saved.");

            } catch (error) {
                message.textContent = error.message;
            }
        };

        const cancel = element("button", "Cancel");

        cancel.type = "button";
        cancel.className = "secondary full-button mt-10";
        cancel.onclick = () => editor.remove();

        editor.append(message, save, cancel);
        panel.append(editor);

        week.focus();
    }

    function render() {
        const dashboard = $("screen-dashboard");

        if (!dashboard) return;

        const anchor = dashboard.querySelector(
            ".dashboard-grid"
        );

        if (!anchor) return;

        let panel = $("gasgoFuelBudgetPanel");

        if (!panel) {
            panel = document.createElement("section");

            panel.id = "gasgoFuelBudgetPanel";

            panel.style.cssText =
                "padding:16px;border-radius:18px;" +
                "border:1px solid rgba(128,128,128,.25);" +
                "margin:16px 0;";

            anchor.after(panel);
        }

        panel.replaceChildren();

        const selected = scope();

        const data = read();

        const stored = Object.prototype.hasOwnProperty.call(
            data, selected
        ) ? data[selected] : {};

        const budget = {
            weekly: validLimit(stored?.weekly)
                ? stored.weekly : 0,
            monthly: validLimit(stored?.monthly)
                ? stored.monthly : 0
        };

        const totals = calculate(
            App.state.fuelLogs || [],
            selected
        );

        panel.append(
            element(
                "h3", "Fuel Budget",
                "margin:0 0 6px;"
            ),
            element(
                "p", scopeName(selected),
                "font-size:13px;opacity:.75;margin:0;"
            ),
            budgetCard(
                "Weekly Budget",
                totals.weekly,
                budget.weekly,
                totals.weekStart + " — " + totals.weekEnd
            ),
            budgetCard(
                "Monthly Budget",
                totals.monthly,
                budget.monthly,
                totals.monthStart + " — " + totals.monthEnd
            )
        );

        const manage = element(
            "button", "Manage Budgets"
        );

        manage.type = "button";
        manage.className = "primary full-button mt-10";

        manage.onclick = () =>
            openEditor(panel, selected, budget);

        panel.append(manage);

        if (storageError) {
            manage.disabled = true;

            panel.append(
                element(
                    "p",
                    "Unable to load saved budgets.",
                    "color:#dc2626;font-size:13px;"
                )
            );
        }


        const cloud = element(
            "div",
            undefined,
            "margin-top:16px;padding-top:14px;" +
            "border-top:1px solid rgba(128,128,128,.25);"
        );

        cloud.append(
            element("strong", "Cloud Fuel Budget"),
            element(
                "p",
                "Automatically sync and restore your fuel budgets.",
                "font-size:12px;opacity:.75;"
            )
        );

        const cloudStatus = element(
            "p",
            cloudMessage,
            "font-size:12px;margin:8px 0;"
        );

        cloudStatus.id = "gasgoBudgetCloudStatus";
        cloudStatus.setAttribute("role", "status");

        cloud.append(cloudStatus);

        for (const [label, action] of [
            ["Backup Budgets", "backup"],
            ["Restore Budgets", "restore"]
        ]) {
            const button = element("button", label);

            button.type = "button";
            button.className = "secondary full-button mt-10";

            button.disabled =
                owner === "guest" ||
                !db ||
                busy ||
                storageError;

            button.onclick = () => runCloud(action);

            cloud.append(button);
        }


        cloud.id = "gasgoSettingsBudgetCloud";

        document.getElementById(
            "settings-cloud-budget"
        ).replaceChildren(cloud);


    }

    const originalDashboard = App.renderDashboard;

    App.renderDashboard = function (...args) {
        const response = originalDashboard.apply(
            this, args
        );

        render();

        return response;
    };

    window.GasGoFuelBudget = {
        calculate,
        periods,
        render,

        connect(client, session) {
            const next = session?.user?.id || "guest";

            const changed =
                next !== owner || client !== db;

            if (changed) {
                generation++;
                clearTimeout(syncTimer);
                busy = false;
            }

            owner = next;
            db = client;

            if (changed) {
                cloudMessage = owner === "guest"
                    ? "Sign in to synchronize budgets."
                    : "Checking cloud budgets...";
            }

            render();

            if (changed && owner !== "guest") {
                queueSync(700);
            }
        }
    };

    document.addEventListener(
        "visibilitychange",
        () => {
            if (!document.hidden) render();
        }
    );

    let previousDay = localDate(new Date());

    setInterval(() => {
        const currentDay = localDate(new Date());

        if (currentDay !== previousDay) {
            previousDay = currentDay;
            render();
        }
    }, 60000);

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", render
        );
    } else {
        render();
    }

})();
