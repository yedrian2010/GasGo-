(function () {
    "use strict";

    const KEY = "gasgo_theme";
    const MODES = ["light", "dark", "system"];
    const system = window.matchMedia("(prefers-color-scheme: dark)");

    function getMode() {
        try {
            const saved = localStorage.getItem(KEY);
            return MODES.includes(saved) ? saved : "dark";
        } catch {
            return "dark";
        }
    }

    function applyTheme() {
        const mode = getMode();

        const theme = mode === "system"
            ? (system.matches ? "dark" : "light")
            : mode;

        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;

        const meta = document.querySelector('meta[name="theme-color"]');

        if (meta) {
            meta.content = theme === "light"
                ? "#f2f5f3"
                : "#080b0a";
        }

        document.querySelectorAll("[data-theme-option]").forEach(button => {
            const active = button.dataset.themeOption === mode;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function setMode(mode) {
        if (!MODES.includes(mode)) return;

        try {
            localStorage.setItem(KEY, mode);
        } catch {
            return;
        }

        applyTheme();
    }

    window.GasGoTheme = {
        getMode,
        setMode,
        applyTheme
    };

    if (system.addEventListener) {
        system.addEventListener("change", applyTheme);
    } else {
        system.addListener(applyTheme);
    }

    window.addEventListener("storage", event => {
        if (event.key === KEY || event.key === null) {
            applyTheme();
        }
    });

    window.addEventListener("pageshow", applyTheme);

    document.addEventListener("DOMContentLoaded", applyTheme);

    applyTheme();
})();
