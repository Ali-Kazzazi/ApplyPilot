// Runs the production web build in a real, hidden Chromium window. The temporary
// profile and in-memory partition keep tests separate from the user's workspace.
const { app, BrowserWindow } = require("electron");
const assert = require("node:assert/strict");
const path = require("node:path");
app.disableHardwareAcceleration();

async function main() {
    assert.ok(process.env.APPLYPILOT_TEST_PROFILE, "run through npm run test:ui");
    app.setPath("userData", process.env.APPLYPILOT_TEST_PROFILE);
    let win;
    try {
        await app.whenReady();
        win = new BrowserWindow({ show: false, webPreferences: {
            partition: "applypilot-ui-tests", contextIsolation: true, nodeIntegration: false, sandbox: true,
        } });
        const errors = [];
        win.webContents.on("console-message", event => {
            if (event.level === "error" || event.level === 3) errors.push(event.message);
        });
        await win.loadFile(path.join(__dirname, "..", "dist", "web", "index.html"));
        const { version } = require("../package.json");
        const result = await win.webContents.executeJavaScript(`(${runChecks.toString()})(${JSON.stringify(version)})`);
        await win.loadFile(path.join(__dirname, "..", "dist", "web", "index.html"));
        await win.webContents.executeJavaScript(`(${checkReload.toString()})()`);
        assert.deepEqual(errors, [], "no browser console errors");
        console.log(result + "; persistence after reload");
    } finally {
        if (win) win.destroy();
        // Chromium can retain a lock on its temporary profile until app shutdown.
        app.quit();
    }
}

async function checkReload() {
    const end = Date.now() + 5000;
    while (!document.querySelector("#footerVersion").textContent) {
        if (Date.now() > end) throw new Error("app did not initialize after reload");
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    const data = await window.api.load();
    if (data.sheets?.length !== 3 || data.sheets[2].cells["2,0"] !== "Helsinki" || data.sheets[1].name !== "فنلاند")
        throw new Error("sheets did not persist after reload");
    document.querySelector('#nav [data-page="sheets"]').click();
    document.querySelector('[data-sheet="2"]').click();
    if (document.querySelector('[data-cell="1,0"]').colSpan !== 2 || !document.querySelector('[data-cell="39,12"]'))
        throw new Error("sheet dimensions or merge did not persist");
    if (document.documentElement.dataset.theme !== "cyberpunk") {
        throw new Error("theme did not persist after reload");
    }
    const email = data.correspondence.find(x => x.id === sessionStorage.getItem("ui-email"));
    const event = data.events.find(x => x.id === sessionStorage.getItem("ui-event"));
    if (!email || email.nextFollowUp !== "" || !event || !data.tasks[0].done || !data.checklistItems[0].done) {
        throw new Error("record edits did not persist after reload");
    }
    document.querySelector('#nav [data-page="calendar"]').click();
    document.querySelector("#nextMonth").click();
    const entry = document.querySelector('.calendar-record[data-record="events"][data-id="' + event.id + '"]');
    if (!entry || entry.closest(".day").querySelector("[data-day]").dataset.day !== event.date) {
        throw new Error("saved event missing from calendar after reload");
    }
}

async function runChecks(version) {
    const checks = [];
    const $ = selector => document.querySelector(selector);
    const expect = (condition, message) => { if (!condition) throw new Error(message); };
    const waitFor = async (condition, message) => {
        const end = Date.now() + 5000;
        while (!condition()) {
            if (Date.now() > end) throw new Error(message);
            await new Promise(resolve => setTimeout(resolve, 10));
        }
    };
    await waitFor(() => $("#footerVersion").textContent, "app did not initialize");
    const click = selector => {
        expect($(selector), "missing control: " + selector);
        $(selector).click();
    };
    const navigate = kind => click('#sidebar [data-page="' + kind + '"]');
    navigate("settings");
    expect($("#footerVersion").textContent === version, "footer version must match package.json");
    expect($("#content").textContent.includes("ApplyPilot " + version + " ·"), "settings must show the release version");
    checks.push("footer and settings version " + version);
    expect($('input[name="theme"]:checked').value === "classic", "classic is the default theme");
    $("#yourName").value = "Unsaved name";
    const backgrounds = new Set();
    for (const id of ["solarized", "nord", "dracula", "classic", "gruvbox", "cyberpunk"]) {
        click('input[name="theme"][value="' + id + '"]');
        const root = document.documentElement;
        const style = getComputedStyle(root);
        expect(root.dataset.theme === id, "theme not applied: " + id);
        expect(style.backgroundColor === getComputedStyle($('.theme-preview[data-theme="' + id + '"]')).backgroundColor,
            "preview does not match applied theme: " + id);
        expect(style.colorScheme === (["classic", "solarized"].includes(id) ? "light" : "dark"), "wrong control theme: " + id);
        backgrounds.add(style.backgroundColor);
    }
    expect(backgrounds.size === 6, "each theme has a distinct background");
    expect($("#yourName").value === "Unsaved name", "switching themes must preserve unsaved input");
    navigate("dashboard");
    navigate("settings");
    expect($('input[name="theme"]:checked').value === "cyberpunk", "theme selection lost after navigation");
    navigate("dashboard");
    checks.push("theme previews, live selection and navigation");
    const fill = values => {
        for (const [field, value] of Object.entries(values)) {
            const input = $("#f_" + field);
            expect(input, "missing field: " + field);
            input.value = value;
        }
    };
    const save = async () => {
        expect($("#recordForm").checkValidity(), "form should be valid");
        $("#recordForm").requestSubmit();
        await waitFor(() => !$("#editDialog"), "save did not finish: " + $("#toast").textContent);
    };
    const create = async (kind, values) => {
        click("#quickAdd");
        click('[data-quick="' + kind + '"]');
        fill(values);
        await save();
        return (await window.api.load())[kind].at(-1).id;
    };
    const record = (kind, id) => $('.calendar-record[data-record="' + kind + '"][data-id="' + id + '"]');
    const dayOf = element => element.closest(".day").querySelector("[data-day]").dataset.day;
    const base = new Date();
    const date = ApplyPilotWorkspace.localDate(new Date(base.getFullYear(), base.getMonth(), 15));
    const movedDate = ApplyPilotWorkspace.localDate(new Date(base.getFullYear(), base.getMonth() + 1, 2));

    // Reproduce the reported flow by creating records through the real forms.
    const university = await create("universities", { name: "Calendar Test University", country: "Canada" });
    const professor = await create("professors", { name: "Calendar Test Professor", universityId: university, followUp: date });
    const position = await create("positions", { title: "Calendar Test PhD", universityId: university, professorId: professor, deadline: date, status: "Preparing", documentsRequired: "CV" });
    const letter = await create("letters", { title: "Calendar Test Letter", subject: "Research inquiry", professorId: professor, positionId: position, followUp: date, sentDate: date, status: "Sent" });
    const email = await create("correspondence", { subject: 'Calendar email <b> & "quote"', professorId: professor, positionId: position, date, nextFollowUp: date, direction: "Outgoing", outcome: "Sent" });
    const task = await create("tasks", { title: "Calendar Test Task", due: date });
    const event = await create("events", { title: "Calendar Test Meeting", date, type: "Meeting" });
    navigate("calendar");
    for (const [kind, id] of [["events", event], ["correspondence", email], ["letters", letter], ["professors", professor], ["positions", position], ["tasks", task]]) {
        expect(record(kind, id), "calendar missing " + kind);
        expect(dayOf(record(kind, id)) === date, "wrong day for " + kind);
        expect(document.querySelectorAll('.calendar-record[data-record="' + kind + '"][data-id="' + id + '"]').length === 1, "duplicate calendar entry");
    }
    expect(record("correspondence", email).textContent.includes('<b> & "quote"'), "email title must render as text");
    expect(!record("correspondence", email).querySelector("b"), "email markup must be escaped");
    const overflow = record("events", event).closest(".day").querySelector("details");
    expect(overflow && overflow.querySelector("summary").textContent === "+3 more", "all six dates should be accessible through overflow");
    overflow.open = true;
    record("correspondence", email).click();
    expect($("#recordDetailsTitle").textContent === 'Calendar email <b> & "quote"', "calendar must open original email details");
    click("#detailsEdit");
    fill({ nextFollowUp: movedDate });
    await save();
    expect(!record("correspondence", email) || dayOf(record("correspondence", email)) !== date, "old follow-up date must disappear");
    click("#nextMonth");
    expect(record("correspondence", email) && dayOf(record("correspondence", email)) === movedDate, "edited email must move across month/year boundary");
    record("correspondence", email).click();
    click("#detailsEdit");
    fill({ nextFollowUp: "" });
    await save();
    expect(!record("correspondence", email), "cleared follow-up must disappear");
    checks.push("email/professor/letter follow-ups, escaping, overflow, details, edit and removal");

    click("#thisMonth");
    record("events", event).click();
    click("#detailsEdit");
    fill({ date: movedDate });
    await save();
    expect(!record("events", event) || dayOf(record("events", event)) !== date, "event must disappear from its old day");
    click("#nextMonth");
    expect(record("events", event) && dayOf(record("events", event)) === movedDate, "event must move to edited date");
    click('[data-day="' + movedDate + '"]');
    expect($("#f_date").value === movedDate, "day click must preset event date");
    fill({ title: "Undated event", date: "" });
    expect(!$("#recordForm").checkValidity(), "undated events must not be silently saved");
    click("#cancelModal");
    checks.push("event create/edit and required date validation");

    navigate("tasks");
    click('[data-edit="tasks:' + task + '"]');
    $("#f_done").checked = true;
    await save();
    navigate("positions");
    click('[data-edit="positions:' + position + '"]');
    fill({ status: "Applied" });
    await save();
    navigate("calendar");
    click("#thisMonth");
    expect(!record("tasks", task), "completed tasks should be hidden");
    expect(record("positions", position), "calendar must retain submitted application deadlines");
    const data = await window.api.load();
    const agenda = ApplyPilotWorkspace.agenda(data);
    expect(!agenda.some(x => x.id === task || x.id === position || x.id === email), "dashboard must exclude completed tasks/applications and cleared follow-ups");
    expect(data.events.length === 1, "follow-ups must not create duplicate stored events");
    checks.push("task completion and dashboard deadline behavior");

    for (const kind of ["dashboard", "universities", "professors", "positions", "letters", "correspondence", "tasks", "documents", "pipeline", "history", "calendar", "checklists", "comparison", "analytics", "settings"]) {
        navigate(kind);
        expect($("#content").textContent.trim(), "empty page: " + kind);
        expect(!$("#content").textContent.includes("could not load"), "page failed: " + kind);
    }
    navigate("history");
    expect($("#content").textContent.includes("Calendar Test Letter"), "letter should remain in activity history");
    expect($("#content").textContent.includes("Calendar email"), "email should remain in activity history");
    $("#globalSearch").value = "Calendar email";
    $("#searchForm").requestSubmit();
    expect($('#content [data-record="correspondence"][data-id="' + email + '"]'), "global search must find the email");
    navigate("checklists");
    const checkbox = $(".check-item");
    checkbox.click();
    await waitFor(() => $(".check-item").checked && $("#content").textContent.includes("1 of 1 complete"), "checklist save failed");
    checks.push("all pages, activity history, global search and checklist save");

    navigate("sheets");
    const submitSheet = () => $(".sheet-dialog form").requestSubmit();
    const addSheet = name => {
        click("#sheetNew");
        $("#sheetName").value = name;
        submitSheet();
    };
    const cell = key => $('[data-cell="' + key + '"]');
    addSheet("Study <A>");
    const clipboard = new DataTransfer();
    clipboard.setData("text/plain", "City\tUniversity\r\nOttawa\tuOttawa\r\n");
    cell("0,0").dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: clipboard }));
    expect(cell("1,1").textContent === "uOttawa", "paste matrix");
    click("#cellMerge");
    expect(cell("0,0").rowSpan === 2 && !cell("1,1"), "merged rectangle");
    click("#cellSplit");
    expect(cell("1,1").textContent === "uOttawa", "unmerge restores values");
    cell("1,0").click();
    cell("1,1").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
    click("#cellMerge");
    addSheet("Second");
    click("#sheetRename");
    $("#sheetName").value = "study <a>";
    submitSheet();
    expect($(".sheet-error").textContent, "duplicate names rejected");
    $("#sheetName").value = "فنلاند";
    submitSheet();
    cell("0,0").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    const editor = cell("0,0").querySelector("textarea");
    editor.value = "Helsinki";
    editor.dispatchEvent(new Event("input"));
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(document.activeElement === cell("1,0"), "Enter advances one row");
    click("#sheetCombine");
    submitSheet();
    expect(cell("2,0").textContent === "Helsinki" && cell("1,0").colSpan === 2, "combined rows preserve merges");
    click("#sheetRows");
    click("#sheetCols");
    expect(cell("39,12"), "sheet expansion");
    addSheet("Temporary");
    click("#sheetDelete");
    submitSheet();
    expect(document.querySelectorAll("[data-sheet]").length === 3, "delete sheet");
    click('[data-sheet="0"]');
    expect(cell("1,0").colSpan === 2 && !cell("2,0").textContent, "unchanged source sheet");
    await waitFor(() => $("#sheetSave").textContent === "Saved", "sheet save failed");
    expect(document.documentElement.scrollWidth <= window.innerWidth, "grid must scroll inside workspace");
    checks.push("sheet CRUD, paste, range selection, cell merge, unmerge, sheet merge and expansion");

    // A real reload verifies persistence in the production IndexedDB adapter.
    sessionStorage.setItem("ui-email", email);
    sessionStorage.setItem("ui-event", event);
    return "UI checks passed: " + checks.join("; ");
}

main().catch(error => {
    console.error(error.stack || error);
    app.exit(1);
});
