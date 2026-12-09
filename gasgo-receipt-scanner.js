
/* GASGO SMART RECEIPT SCANNER V1 */

(() => {
    "use strict";

    const App = window.GasGoApp;
    const $ = id => document.getElementById(id);

    let worker = null;
    let busy = false;
    let generation = 0;
    let result = null;
    let originalVehicle = null;

    function status(message) {
        const el = $("gasgoReceiptStatus");
        if (el) el.textContent = message;
    }

    function number(value) {
        if (!value) return null;

        const n = Number(
            value.replace(",", ".")
        );

        return Number.isFinite(n) && n > 0
            ? n : null;
    }

    function parse(text) {
        const raw = String(text || "");
        const lines = raw.split(/\r?\n/)
            .map(line => line.trim())
            .filter(Boolean);

        const source = lines.join("\n");

        const data = {
            station: null,
            date: null,
            fuel: null,
            liters: null,
            price: null,
            total: null,
            warnings: []
        };

        const brands = [
            ["PUMA", "Puma"],
            ["SHELL", "Shell"],
            ["TOTALENERGIES", "TotalEnergies"],
            ["TOTAL ENERGIES", "TotalEnergies"],
            ["GULF", "Gulf"],
            ["TEXACO", "Texaco"],
            ["MOBIL", "Mobil"],
            ["SUNOCO", "Sunoco"],
            ["COSTCO", "Costco"],
            ["ECO MAXX", "Eco Maxx"],
            ["ECO MAX", "Eco Max"]
        ];

        for (const [pattern, name] of brands) {
            if (source.toUpperCase().includes(pattern)) {
                data.station = name;
                break;
            }
        }

        function dateValue(y, m, d) {
            const value =
                String(y).padStart(4, "0") + "-" +
                String(m).padStart(2, "0") + "-" +
                String(d).padStart(2, "0");

            const parsed = new Date(
                value + "T00:00:00Z"
            );

            return Number.isFinite(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === value
                ? value : null;
        }

        const iso = source.match(
            /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/
        );

        const local = source.match(
            /\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2}|\d{2})\b/
        );

        if (iso) {
            data.date = dateValue(
                Number(iso[1]),
                Number(iso[2]),
                Number(iso[3])
            );
        } else if (local) {
            let a = Number(local[1]);
            let b = Number(local[2]);
            let y = Number(local[3]);

            if (y < 100) y += 2000;

            if (a > 12) {
                data.date = dateValue(y, b, a);
            } else if (b > 12 || a === b) {
                data.date = dateValue(y, a, b);
            } else {
                data.warnings.push(
                    "Ambiguous receipt date. Enter it manually."
                );
            }
        }

        const fuelTypes = [];

        if (/\b(DIESEL|DI[EÉ]SEL)\b/i.test(source)) {
            fuelTypes.push("diesel");
        }

        if (/\b(PREMIUM|SUPER|SUPREME)\b/i.test(source)) {
            fuelTypes.push("premium");
        }

        if (/\b(REGULAR|UNLEADED|CORRIENTE)\b/i.test(source)) {
            fuelTypes.push("regular");
        }

        if (fuelTypes.length === 1) {
            data.fuel = fuelTypes[0];
        }

        if (fuelTypes.length > 1) {
            data.warnings.push(
                "Multiple fuel types detected. Select the correct one."
            );
        }

        const liters =
            source.match(
                /\b(?:LITERS?|LITROS?|VOLUME|VOLUMEN)\s*[:=]?\s*(\d{1,3}[.,]\d{1,4})\b/i
            ) ||
            source.match(
                /\b(\d{1,3}[.,]\d{1,4})\s*(?:LITERS?|LITROS?|LTR|L)\b/i
            );

        const price = source.match(
            /(?:PRICE\s*(?:\/|PER)\s*(?:LITER|LITRE|L)|PRECIO\s*(?:\/|POR)\s*(?:LITRO|L)|UNIT PRICE)\s*[:=]?\s*\$?\s*(\d{1,2}[.,]\d{2,4})\b/i
        );

        const total = source.match(
            /(?:^|\n)\s*(?:GRAND TOTAL|TOTAL SALE|TOTAL VENTA|TOTAL A PAGAR|TOTAL)\s*[:=]?\s*\$?\s*(\d{1,5}[.,]\d{2})\b/i
        );

        data.liters = number(liters?.[1]);
        data.price = number(price?.[1]);
        data.total = number(total?.[1]);

        if (/\b(GALLONS?|GALONES?|GAL)\b/i.test(source)) {
            data.warnings.push(
                "Gallons detected. Verify units before entering liters."
            );

            data.liters = null;
            data.price = null;
        }

        if (data.liters && data.price && data.total) {
            const calculated = data.liters * data.price;

            if (Math.abs(calculated - data.total) > 0.05) {
                data.warnings.push(
                    "Receipt total does not match liters × price."
                );
            }
        }

        return data;
    }

    async function loadLibrary() {
        if (window.Tesseract) return;

        await new Promise((resolve, reject) => {
            const script = document.createElement("script");

            script.src =
                "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                reject(new Error("Unable to load OCR library."));
            };

            document.head.appendChild(script);
        });
    }

    function renderResult(data) {
        const box = $("gasgoReceiptResult");
        box.replaceChildren();

        const fields = [
            ["Station", data.station],
            ["Date", data.date],
            ["Fuel", data.fuel],
            ["Liters", data.liters],
            ["Price / L", data.price],
            ["Receipt total", data.total]
        ];

        for (const [label, value] of fields) {
            const row = document.createElement("p");
            row.style.margin = "5px 0";

            row.textContent = label + ": " +
                (value === null
                    ? "Not detected"
                    : String(value));

            box.appendChild(row);
        }

        for (const warning of data.warnings) {
            const row = document.createElement("p");

            row.style.color = "#d97706";
            row.textContent = warning;

            box.appendChild(row);
        }

        box.hidden = false;

        $("gasgoReceiptApply").hidden =
            !fields.slice(0, 5)
                .some(([, value]) => value !== null);
    }

    async function scan(file) {
        if (!file || busy) return;

        if (!file.type.startsWith("image/")) {
            status("Select a supported image.");
            return;
        }

        if (file.size > 15 * 1024 * 1024) {
            status("Image exceeds the 15 MB limit.");
            return;
        }

        busy = true;
        result = null;

        const token = ++generation;

        originalVehicle =
            App.state.garage?.activeVehicleId;

        $("gasgoReceiptApply").hidden = true;
        $("gasgoReceiptResult").hidden = true;
        $("gasgoReceiptCamera").disabled = true;
        $("gasgoReceiptUpload").disabled = true;

        try {
            status("Preparing receipt scanner...");

            await loadLibrary();

            if (token !== generation) return;

            worker = await Tesseract.createWorker(
                "eng+spa",
                1,
                {
                    logger: info => {
                        if (token !== generation) return;

                        if (info.status === "recognizing text") {
                            status(
                                "Reading receipt... " +
                                Math.round(info.progress * 100) +
                                "%"
                            );
                        }
                    }
                }
            );

            if (token !== generation) return;

            const output = await worker.recognize(file);

            if (token !== generation) return;

            result = parse(output.data.text);

            renderResult(result);

            status(
                "Review detected information before applying."
            );

        } catch (error) {
            if (token === generation) {
                console.error("Receipt Scanner:", error);

                status(
                    "Unable to scan receipt. Try another image or enter details manually."
                );
            }
        } finally {
            if (worker) {
                try {
                    await worker.terminate();
                } catch {}

                worker = null;
            }

            busy = false;

            $("gasgoReceiptCamera").disabled = false;
            $("gasgoReceiptUpload").disabled = false;
        }
    }

    function apply() {
        if (!result || busy) return;

        if (
            originalVehicle !==
            App.state.garage?.activeVehicleId
        ) {
            status("Vehicle changed. Scan the receipt again.");
            return;
        }

        const fields = {
            logStation: result.station,
            logDate: result.date,
            logFuel: result.fuel,
            logLiters: result.liters,
            logPrice: result.price
        };

        if (!window.confirm(
            "Apply detected receipt information to the fuel form?"
        )) return;

        for (const [id, value] of Object.entries(fields)) {
            if (value !== null && $(id)) {
                $(id).value = String(value);
            }
        }

        App.updateFuelLogPreview();

        status(
            "Information applied. Verify all fields before saving."
        );
    }

    function reset() {
        generation++;
        result = null;
        originalVehicle = null;

        if ($("gasgoReceiptResult")) {
            $("gasgoReceiptResult").hidden = true;
            $("gasgoReceiptApply").hidden = true;
            $("gasgoReceiptResult").replaceChildren();
        }

        status(busy
            ? "Previous scan is finishing..."
            : "Scan a receipt to fill in available details.");
    }

    function mount() {
        const field = $("logDate")?.closest(".field");

        if (!field || $("gasgoReceiptScanner")) return;

        const panel = document.createElement("section");

        panel.id = "gasgoReceiptScanner";
        panel.className = "field full";

        panel.style.cssText =
            "padding:16px;border-radius:16px;" +
            "border:1px solid rgba(128,128,128,.35);" +
            "grid-column:1/-1;";

        panel.innerHTML = `
            <h3 style="margin:0 0 8px">
                Smart Receipt Scanner
            </h3>

            <p class="muted">
                Scan a fuel receipt or upload an image.
            </p>

            <input id="gasgoReceiptCameraInput"
                type="file"
                accept="image/*"
                capture="environment"
                hidden>

            <input id="gasgoReceiptUploadInput"
                type="file"
                accept="image/*"
                hidden>

            <button type="button"
                id="gasgoReceiptCamera"
                class="primary full-button mt-10">
                Scan Receipt
            </button>

            <button type="button"
                id="gasgoReceiptUpload"
                class="secondary full-button mt-10">
                Upload Receipt
            </button>

            <p id="gasgoReceiptStatus"
                class="muted mt-10"
                role="status"></p>

            <div id="gasgoReceiptResult"
                class="mt-10"
                hidden></div>

            <button type="button"
                id="gasgoReceiptApply"
                class="primary full-button mt-10"
                hidden>
                Apply Receipt Details
            </button>
        `;

        field.before(panel);

        $("logPrice").step = "0.001";
        $("logLiters").step = "0.001";

        $("gasgoReceiptCamera").onclick = () =>
            $("gasgoReceiptCameraInput").click();

        $("gasgoReceiptUpload").onclick = () =>
            $("gasgoReceiptUploadInput").click();

        [
            "gasgoReceiptCameraInput",
            "gasgoReceiptUploadInput"
        ].forEach(id => {
            $(id).onchange = event => {
                const file = event.target.files?.[0];

                event.target.value = "";

                if (file) scan(file);
            };
        });

        $("gasgoReceiptApply").onclick = apply;

        reset();
    }

    const originalOpen = App.openFuelLogModal;

    App.openFuelLogModal = function (...args) {
        const response = originalOpen.apply(this, args);

        mount();
        reset();

        return response;
    };

    const originalClose = App.closeFuelLogModal;

    App.closeFuelLogModal = function (...args) {
        reset();

        return originalClose.apply(this, args);
    };

    window.GasGoReceiptScanner = {
        parse
    };

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", mount
        );
    } else {
        mount();
    }

})();
