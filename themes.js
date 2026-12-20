// Restore the local appearance before the workspace is painted.
const ApplyPilotThemes = (() => {
    const options = [
        ["classic", "Classic"],
        ["solarized", "Solarized Light"],
        ["gruvbox", "Gruvbox"],
        ["nord", "Nord"],
        ["dracula", "Dracula"],
        ["cyberpunk", "Cyberpunk"],
    ];
    const key = "applypilot:theme";
    const root = document.documentElement;
    function apply(value) {
        const theme = options.some(([id]) => id === value) ? value : "classic";
        root.dataset.theme = theme;
        document.querySelector('meta[name="theme-color"]').content =
            getComputedStyle(root).getPropertyValue("--banner").trim();
    }

    let saved;
    try {
        saved = localStorage.getItem(key);
    } catch {
        // Storage may be disabled in the browser.
    }
    apply(saved);

    function select(value) {
        apply(value);
        try {
            localStorage.setItem(key, root.dataset.theme);
            return true;
        } catch {
            return false;
        }
    }

    return { options, select };
})();
