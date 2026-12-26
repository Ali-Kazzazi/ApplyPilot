const meta = {
    correspondence: {
        name: "Email history",
        singular: "Email log",
        fields: [
            ["subject", "Subject", "text", 1],
            ["professorId", "Professor", "professors"],
            ["positionId", "Position", "positions"],
            ["direction", "Direction", "options:Outgoing|Incoming"],
            ["date", "Date", "date"],
            [
                "outcome",
                "Outcome",
                "options:Sent|Replied|Interested|Declined|Follow-up required|Other",
            ],
            ["nextFollowUp", "Next follow-up", "date"],
            ["notes", "Notes / summary", "textarea", 1],
        ],
    },
    documents: {
        name: "Documents",
        singular: "Document",
        fields: [
            ["title", "Document title", "text", 1],
            [
                "category",
                "Category",
                "options:CV|SOP|Transcript|Recommendation|Language test|Portfolio|Other",
            ],
            ["positionId", "Position", "positions"],
            ["version", "Version"],
            ["status", "Status", "options:Draft|Ready|Submitted|Needs revision"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
    universities: {
        name: "Universities",
        singular: "University",
        fields: [
            ["name", "University name", "text", 1],
            ["country", "Country"],
            ["city", "City"],
            ["ranking", "Ranking"],
            ["acceptanceRate", "Acceptance rate (%)"],
            ["deadline", "Application deadline", "date"],
            ["scholarship", "Scholarships"],
            ["website", "Website", "url"],
            ["tuition", "Tuition / fees"],
            ["applicationFee", "Application fee"],
            ["language", "Language requirements"],
            ["funding", "Funding opportunities"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
    professors: {
        name: "Professors",
        singular: "Professor",
        fields: [
            ["name", "Full name", "text", 1],
            ["universityId", "University", "universities"],
            ["department", "Department"],
            ["email", "Email", "email"],
            ["research", "Research interests"],
            ["publications", "Key publications / DOI links", "textarea", 1],
            ["fit", "Research fit (1–5)", "options:1|2|3|4|5"],
            ["website", "Website", "url"],
            [
                "status",
                "Contact status",
                "options:Not contacted|Draft ready|Contacted|Replied|Interested|Not available",
            ],
            ["lastContact", "Last contact", "date"],
            ["followUp", "Follow-up date", "date"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
    positions: {
        name: "Positions",
        singular: "Position",
        fields: [
            ["title", "Program / position title", "text", 1],
            ["degree", "Degree", "options:PhD|Master|Research assistant|Other"],
            ["universityId", "University", "universities"],
            ["professorId", "Supervisor", "professors"],
            ["field", "Research area"],
            ["funding", "Funding / stipend"],
            ["deadline", "Deadline", "date"],
            ["url", "Application link", "url"],
            [
                "status",
                "Application status",
                "options:Interested|Preparing|Applied|Interview|Offer|Rejected|Withdrawn",
            ],
            ["requirements", "Requirements", "textarea", 1],
            ["documentsRequired", "Required documents (one per line)", "textarea", 1],
            ["applicationCost", "Application cost"],
            ["decisionDate", "Decision date", "date"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
    letters: {
        name: "Letters",
        singular: "Letter",
        fields: [
            ["title", "Letter title", "text", 1],
            [
                "type",
                "Type",
                "options:First contact|Follow-up|Statement of purpose|Motivation letter|Thank you|Other",
            ],
            ["professorId", "Recipient professor", "professors"],
            ["positionId", "Related position", "positions"],
            ["subject", "Email subject", "text", 1],
            ["status", "Status", "options:Draft|Ready|Sent|Replied"],
            ["sentDate", "Sent date", "date"],
            ["followUp", "Follow-up date", "date"],
            [
                "template",
                "Template",
                "options:Custom|First contact|Follow-up|Thank you|Interview reply",
            ],
            ["body", "Letter body", "rich", 1],
        ],
    },
    events: {
        name: "Calendar",
        singular: "Event",
        fields: [
            ["title", "Event title", "text", 1],
            ["date", "Date", "date", 1, true],
            ["time", "Time", "time"],
            [
                "type",
                "Type",
                "options:Deadline|Interview|Follow-up|Meeting|Exam|Other",
            ],
            ["positionId", "Related position", "positions"],
            ["professorId", "Related professor", "professors"],
            ["universityId", "Related university", "universities"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
    tasks: {
        name: "Tasks",
        singular: "Task",
        fields: [
            ["title", "Task", "text", 1],
            ["due", "Due date", "date"],
            ["priority", "Priority", "options:Low|Medium|High"],
            ["positionId", "Related position", "positions"],
            ["professorId", "Related professor", "professors"],
            ["universityId", "Related university", "universities"],
            ["done", "Completed", "checkbox"],
            ["notes", "Notes", "textarea", 1],
        ],
    },
};
let db,
    appVersion,
    page = "dashboard",
    filter = "",
    month = new Date().getMonth(),
    year = new Date().getFullYear();
let historyFilters = ActivityHistory.defaults();
const historyKinds = {
    professors: "Professor contact",
    letters: "Letter",
    correspondence: "Email",
};
const $ = (s) => document.querySelector(s),
    esc = (v) =>
        String(v ?? "").replace(
            /[&<>"']/g,
            (c) =>
                ({
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;",
                })[c],
        ),
    today = () => ApplyPilotWorkspace.localDate(),
    uid = () => ApplyPilotData.newId(),
    label = (kind, id) =>
        db[kind]?.find((x) => x.id === id)?.name ||
        db[kind]?.find((x) => x.id === id)?.title ||
        "—";
function toast(msg) {
    let t = $("#toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window.tt);
    window.tt = setTimeout(() => (t.style.display = "none"), 2500);
}
async function persist() {
    try {
        await window.api.save(db);
        return true;
    } catch (e) {
        toast("Save failed: " + e.message);
        return false;
    }
}
const iconPaths = {
    sheets: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11m6-11v11"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    universities: '<path d="m3 9 9-6 9 6H3Zm2 0v10m7-10v10m7-10v10M3 21h18"/>',
    professors: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m5 10v-3a6 6 0 0 0-3-5"/>',
    positions: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a22 22 0 0 0 18 0m-9 0v4"/>',
    letters: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-14 4h2m3 0h2m-7 3h2"/>',
    tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',
    pipeline: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/>',
    correspondence: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
    history: '<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7m2-4v5l3 2"/>',
    documents: '<path d="m8 13 7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7l9-9"/>',
    checklists: '<path d="m3 6 2 2 4-4m3 2h9M3 13l2 2 4-4m3 2h9M3 20l2 2 4-4m3 2h9"/>',
    comparison: '<path d="M12 3v18m-5 0h10M4 7h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z"/>',
    analytics: '<path d="M3 3v18h18M7 16v-4m5 4V8m5 8V5"/>',
    settings: '<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="11" r="3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
};
function icon(name) {
    return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name === "events" ? "calendar" : name] || iconPaths.positions}</svg>`;
}
let agendaView = "upcoming";
function initNav() {
    const names = {
        dashboard: "Overview", calendar: "Calendar", pipeline: "Application pipeline", sheets: "Sheets",
        comparison: "Compare universities", analytics: "Analytics", checklists: "Checklists",
        documents: "Documents", correspondence: "Email history", history: "Activity history",
    };
    const groups = [
        ["WORKSPACE", ["dashboard", "calendar", "tasks", "sheets"]],
        ["YOUR APPLICATIONS", ["universities", "professors", "positions", "pipeline", "comparison"]],
        ["PREPARATION & INSIGHTS", ["letters", "correspondence", "documents", "checklists", "history", "analytics"]],
    ];
    $("#nav").innerHTML = groups.map(([heading, pages]) => `<div class="nav-group"><div class="nav-heading">${heading}</div>${pages.map(k => {
        const name = meta[k]?.name || names[k];
        const count = k === "tasks" ? db.tasks.filter(x => !x.done).length : ["positions", "universities", "professors"].includes(k) ? db[k].length : 0;
        return `<button data-page="${k}" class="${page === k ? "active" : ""}" ${page === k ? 'aria-current="page"' : ""} title="${name}" aria-label="${name}">${icon(k)}<span class="label">${name}</span>${count ? `<span class="nav-count">${count}</span>` : ""}</button>`;
    }).join("")}</div>`).join("");
    $(".side-setting").classList.toggle("active", page === "settings");
    $(".side-setting").setAttribute("aria-current", page === "settings" ? "page" : "false");
}
function setPage(p) {
    page = p;
    filter = "";
    $("#globalSearch").value = "";
    closeNavigation(false);
    render();
    $("#content").focus({ preventScroll: true });
    window.scrollTo(0, 0);
}
function render() {
    initNav();
    let titles = {
        sheets: ["Sheets", "Organize your data in tables and combine sheets without changing the originals."],
        dashboard: [
            "Your next chapter.",
            "Every opportunity, conversation and deadline. One clear view.",
        ],
        pipeline: [
            "Application pipeline",
            "See every opportunity from discovery to decision.",
        ],
        settings: ["Settings & backup", "Choose a theme and manage your workspace data."],
        search: ["Search your workspace", `Results for “${filter}” across all your records.`],
        history: ["Activity history", "Follow professor contacts, letters and emails in one timeline."],
    };
    let t = titles[page] || [
        meta[page]?.name ||
        {
            comparison: "University comparison",
            analytics: "Application analytics",
            checklists: "Document checklists",
        }[page] ||
        "Calendar",
        "Stay organized and keep your applications moving.",
    ];
    $("#title").textContent = t[0];
    $("#subtitle").textContent = t[1];
    $("#breadcrumb").textContent = "WORKSPACE / " + t[0].toUpperCase();
    document.title = `${page === "dashboard" ? "Overview" : t[0]} · ApplyPilot`;
    $("#content").innerHTML =
        page === "sheets" ? '<section id="sheets" aria-label="Sheets"></section>' :
        page === "search" ? searchResults() : page === "history"
            ? activityHistory()
            : page === "dashboard"
            ? dashboard()
            : page === "calendar"
                ? calendar()
                : page === "pipeline"
                    ? pipeline()
                    : page === "settings"
                        ? settings()
                        : page === "comparison"
                            ? comparison()
                            : page === "analytics"
                                ? analytics()
                                : page === "checklists"
                                    ? checklists()
                                    : listing(page);
    attachActions();
}
function pill(s) {
    let x = String(s || "—");
    let c = /offer|replied|interested|sent|completed/i.test(x)
        ? "green"
        : /reject|withdraw|not available/i.test(x)
            ? "red"
            : /applied|preparing|interview|ready|high/i.test(x)
                ? "orange"
                : "";
    return `<span class="pill ${c}">${esc(x)}</span>`;
}
const recordReferences = {
    universityId: "universities",
    professorId: "professors",
    positionId: "positions",
};
const recordTitle = (item) => item?.name || item?.title || item?.subject || "Untitled";
function recordButton(kind, id, content, className = "record-link") {
    return `<button type="button" class="${className}" data-record="${kind}" data-id="${esc(id)}">${content}</button>`;
}
function referenceButton(kind, id) {
    if (!id) return "—";
    const item = db[kind].find((record) => record.id === id);
    return item ? recordButton(kind, id, esc(recordTitle(item))) : `Unavailable (${esc(id)})`;
}
function displayDate(value, options = { month: "short", day: "numeric" }) {
    return new Date(value + "T12:00:00").toLocaleDateString("en", options);
}
function dashboard() {
    const day = today();
    const agenda = ApplyPilotWorkspace.agenda(db);
    const upcoming = agenda.filter(x => x.when >= day);
    const overdue = agenda.filter(x => x.when < day && x.kind !== "events");
    const visible = (agendaView === "overdue" ? overdue : upcoming).slice(0, 5);
    const applied = db.positions.filter(x => ["Applied", "Interview", "Offer"].includes(x.status)).length;
    const completed = db.tasks.filter(x => x.done).length;
    const progress = db.positions.length ? Math.round(applied / db.positions.length * 100) : 0;
    const next = upcoming[0];
    const tasks = db.tasks.filter(x => !x.done).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")).slice(0, 3);
    const stages = [["Exploring", ["Interested", "Preparing"], "exploring"], ["Applied", ["Applied"], "applied"], ["Interview", ["Interview"], "interview"], ["Decisions", ["Offer", "Rejected", "Withdrawn"], "decisions"]];
    return `<div class="overview-kicker"><span class="live-dot" aria-hidden="true"></span> YOUR APPLICATION COMMAND CENTER <span class="kicker-line"></span><span>Keep moving forward</span></div>
    <div class="journey-banner"><div class="journey-copy"><div class="banner-label">THE BIG PICTURE</div><h2>${db.positions.length ? "A world of possibilities.<br>One step closer." : "Your ambitions deserve<br>a plan of their own."}</h2><p>${db.positions.length ? `${db.positions.length} ${db.positions.length === 1 ? "opportunity" : "opportunities"} on your radar. Make your next move count.` : "Find your fit, build connections and bring your next chapter into focus."}</p><button class="btn banner-cta" data-${db.positions.length ? 'page="pipeline"' : 'add="positions"'}>${db.positions.length ? "View application pipeline" : "Track your first position"} ${icon("arrow")}</button></div>
    <div class="next-step"><div class="banner-label">${next ? "NEXT ON YOUR HORIZON" : "A GOOD PLACE TO START"}</div>${next ? `<div class="next-date">${icon("calendar")} ${displayDate(next.when, { weekday: "short", month: "short", day: "numeric" })}</div>${recordButton(next.kind, next.id, esc(next.title), "next-record")}<span class="next-type">${esc(next.type)}</span>` : `<div class="next-date">${icon("universities")} Make room for possibility</div><b>Add a university to your shortlist.</b><p>Keep the details that matter, together.</p><button class="link" data-add="universities">Add a university →</button>`}</div><div class="orbit" aria-hidden="true"></div></div>
    <div class="grid stats">${[
        ["universities", db.universities.length, "Universities saved", "Build your shortlist"],
        ["positions", db.positions.length, "Positions tracked", "Discover your next move"],
        ["professors", db.professors.filter(x => ["Contacted", "Replied", "Interested", "Not available"].includes(x.status)).length, "Professors contacted", "Conversations that count"],
        ["pipeline", applied, "Applications submitted", "From ambition to action"],
    ].map(([kind, value, name, hint]) => `<button class="card stat" data-page="${kind}"><div class="stat-top"><span class="bubble">${icon(kind)}</span><span class="stat-arrow" aria-hidden="true">↗</span></div><strong>${value}</strong><p>${name}</p><span class="stat-hint">${hint}</span></button>`).join("")}</div>
    <div class="grid dashboard-columns"><div class="card agenda-card"><div class="section-head"><div><div class="eyebrow">STAY ONE STEP AHEAD</div><h2>Dates that matter</h2></div><button class="link" data-page="calendar" aria-label="View calendar">${icon("calendar")}<span>Calendar</span></button></div>
    <div class="agenda-tabs" role="group" aria-label="Reminder view"><button data-agenda="upcoming" aria-pressed="${agendaView === "upcoming"}">Upcoming <span>${upcoming.length}</span></button><button data-agenda="overdue" aria-pressed="${agendaView === "overdue"}">Past due <span>${overdue.length}</span></button></div>
    <div class="agenda-list">${visible.length ? visible.map(x => `<div class="agenda-row"><div class="date-tile ${x.when < day ? "past" : ""}"><span>${displayDate(x.when, { month: "short" })}</span><b>${Number(x.when.slice(8))}</b></div><div class="agenda-info">${recordButton(x.kind, x.id, esc(x.title))}<small>${x.when === day ? "Today" : displayDate(x.when, { weekday: "long", month: "short", day: "numeric", year: "numeric" })}</small></div>${pill(x.type)}</div>`).join("") : `<div class="empty"><div class="empty-icon">${icon("calendar")}</div><b>${agendaView === "overdue" ? "Nothing past due. A fresh start." : "A little breathing room."}</b><span>${agendaView === "overdue" ? "All your dated reminders are up to date." : "Add a deadline or plan your next step."}</span><button class="btn sm" data-add="events">Add a reminder</button></div>`}</div>${(agendaView === "overdue" ? overdue : upcoming).length > 5 ? '<p class="small muted agenda-note">Showing the first 5 reminders. Open the calendar or each record to review more.</p>' : ""}</div>
    <div class="card progress-card"><div class="section-head"><div><div class="eyebrow">SMALL STEPS, REAL PROGRESS</div><h2>Your application journey</h2></div>${icon("spark")}</div><div class="progress-total"><strong>${progress}<span>%</span></strong><span>${applied} of ${db.positions.length}<br>positions submitted</span></div><div class="progress" role="progressbar" aria-label="Positions submitted" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><div style="width:${progress}%"></div></div><div class="stage-list">${stages.map(([name, statuses, cls]) => `<div class="stage-row"><span class="stage-dot ${cls}" aria-hidden="true"></span><span>${name}</span><strong>${db.positions.filter(x => statuses.includes(x.status || "Interested")).length}</strong></div>`).join("")}</div><button class="link progress-link" data-page="pipeline">See the full pipeline ${icon("arrow")}</button></div></div>
    <div class="grid dashboard-columns lower-dashboard"><div class="card"><div class="section-head"><div><div class="eyebrow">POSSIBILITY, BOOKMARKED</div><h2>Recently added positions</h2></div><button class="link" data-page="positions">View all ${icon("arrow")}</button></div>${db.positions.length ? db.positions.slice(-4).reverse().map(x => `<div class="row position-row"><span class="position-mark">${icon("positions")}</span><div class="row-copy">${recordButton("positions", x.id, esc(x.title))}<small>${referenceButton("universities", x.universityId)}${x.degree ? " · " + esc(x.degree) : ""}</small></div>${pill(x.status || "Interested")}</div>`).join("") : `<div class="empty"><div class="empty-icon">${icon("positions")}</div><b>Your next opportunity belongs here.</b><span>Save a program or research opening to get started.</span><button class="btn sm" data-add="positions">Add a position</button></div>`}</div>
    <div class="card"><div class="section-head"><div><div class="eyebrow">MAKE A LITTLE HEADWAY</div><h2>Your next steps</h2></div><button class="link" data-page="tasks">All tasks ${icon("arrow")}</button></div><p class="task-summary">${completed} of ${db.tasks.length} tasks complete</p>${tasks.map(x => `<div class="row task-row">${icon("tasks")}<div class="row-copy">${recordButton("tasks", x.id, esc(x.title))}<small>${x.due ? (x.due < day ? "Past due · " : "Due ") + displayDate(x.due) : "No due date"}</small></div>${x.priority ? pill(x.priority) : ""}</div>`).join("") || `<div class="empty compact"><b>A clear list. A clearer mind.</b><span>Break your application into manageable steps.</span></div>`}<button class="btn task-add" data-add="tasks">＋ Add a task</button></div></div>`;
}
function empty(t, s) {
    return `<div class="empty"><div class="empty-icon">${icon("documents")}</div><b>${esc(t)}</b><span>${esc(s)}</span></div>`;
}
function searchResults() {
    const results = ApplyPilotWorkspace.search(db, filter, Object.keys(meta));
    return `<div class="search-summary"><span>${results.length} ${results.length === 1 ? "result" : "results"} for <b>${esc(filter)}</b></span><button class="btn sm" data-page="dashboard">Back to overview</button></div>${results.length ? Object.entries(meta).map(([kind, config]) => {
        const matches = results.filter(x => x.kind === kind);
        if (!matches.length) return "";
        return `<div class="card search-group"><div class="section-head"><h2>${icon(kind)} ${config.name}</h2><span class="pill">${matches.length} ${matches.length === 1 ? "match" : "matches"}</span></div>${matches.map(({ record }) => `<div class="row"><div class="row-copy">${recordButton(kind, record.id, esc(recordTitle(record)))}<small>${esc(record.country || record.research || record.subject || record.category || record.date || "")}${record.universityId ? " · " + referenceButton("universities", record.universityId) : ""}</small></div>${record.status ? pill(record.status) : ""}</div>`).join("")}</div>`;
    }).join("") : `<div class="card">${empty("No matches yet", "Try a university, professor, research topic or a different keyword.")}</div>`}`;
}
function activityHistory() {
    const entries = ActivityHistory.buildEntries(db);
    const items = ActivityHistory.filterEntries(entries, historyFilters, filter);
    const professors = [...db.professors].sort((a, b) => sortCollator.compare(a.name || "", b.name || ""));
    const invalidRange = historyFilters.from && historyFilters.to && historyFilters.from > historyFilters.to;
    return `<div class="toolbar"><input id="listSearch" aria-label="Search activity history" placeholder="Search professors, letters and emails..." value="${esc(filter)}"></div>
        <div class="sort-panel history-filters">
            <label class="sort-control">Professor <select id="historyProfessor"><option value="">All professors</option>${professors.map((p) => `<option value="${esc(p.id)}" ${historyFilters.professorId === p.id ? "selected" : ""}>${esc(p.name)}${p.universityId ? " · " + esc(label("universities", p.universityId)) : ""}</option>`).join("")}</select></label>
            <label class="sort-control">Record type <select id="historyKind"><option value="">All record types</option>${Object.entries(historyKinds).map(([key, title]) => `<option value="${key}" ${historyFilters.kind === key ? "selected" : ""}>${title}</option>`).join("")}</select></label>
            <label class="sort-control">From <input type="date" id="historyFrom" value="${esc(historyFilters.from)}" ${historyFilters.to ? `max="${esc(historyFilters.to)}"` : ""}></label>
            <label class="sort-control">To <input type="date" id="historyTo" value="${esc(historyFilters.to)}" ${historyFilters.from ? `min="${esc(historyFilters.from)}"` : ""}></label>
            <button class="btn sort-reset" id="resetHistory">Reset filters</button>
            <span class="sort-count" role="status">Showing ${items.length} of ${entries.length}</span>
        </div>
        <p class="muted small">Newest first, using professor last-contact dates, letter sent dates and email log dates. Undated records appear last and are excluded when filtering by date. This view reflects current records, not an edit log.</p>
        ${invalidRange ? '<p class="notice" role="alert">The From date must be on or before the To date.</p>' : ""}
        ${items.length ? `<ol class="history-timeline">${items.map((entry) => `<li class="card history-entry">
            <div class="history-date">${entry.date ? `<time datetime="${entry.date}">${entry.date}</time>` : "No date recorded"}<span class="muted small">${entry.kind === "professors" ? "Last contact" : entry.kind === "letters" ? "Sent date" : "Email date"}</span></div>
            <div class="history-content"><div class="history-tags">${pill(historyKinds[entry.kind])}${entry.direction ? pill(entry.direction) : ""}${entry.status ? pill(entry.status) : ""}</div>
                <h2>${recordButton(entry.kind, entry.id, esc(entry.title))}</h2><p class="muted small">${[entry.professorId ? referenceButton("professors", entry.professorId) : esc(entry.professorName), entry.universityId ? referenceButton("universities", entry.universityId) : "", entry.positionId ? referenceButton("positions", entry.positionId) : ""].filter(Boolean).join(" · ")}</p>
                ${entry.detail ? `<p class="history-detail">${esc(entry.detail.slice(0, 300))}${entry.detail.length > 300 ? "…" : ""}</p>` : ""}</div>
            ${recordButton(entry.kind, entry.id, "Open record", "btn sm")}
        </li>`).join("")}</ol>` : `<div class="card">${empty(entries.length ? "No matching activity" : "No activity yet", entries.length ? "Try clearing search or filters." : "Add professors, letters or email logs to see them here.")}</div>`}`;
}
function attachHistoryActions() {
    if (["professors", "letters", "correspondence"].includes(page)) {
        const button = document.createElement("button");
        button.className = "btn";
        button.textContent = "View activity history";
        button.onclick = () => {
            historyFilters = { ...ActivityHistory.defaults(), kind: page === "professors" ? "" : page };
            setPage("history");
        };
        $(".toolbar").append(button);
        if (page === "professors") document.querySelectorAll("[data-edit]").forEach((edit) => {
            const button = document.createElement("button");
            button.className = "btn sm";
            button.textContent = "History";
            button.onclick = () => {
                historyFilters = { ...ActivityHistory.defaults(), professorId: edit.dataset.edit.slice("professors:".length) };
                setPage("history");
            };
            edit.after(button);
        });
    }
    if (page !== "history") return;
    for (const [id, key] of [["historyProfessor", "professorId"], ["historyKind", "kind"], ["historyFrom", "from"], ["historyTo", "to"]]) {
        $("#" + id).onchange = (event) => {
            historyFilters[key] = event.target.value;
            render();
            $("#" + id).focus();
        };
    }
    $("#resetHistory").onclick = () => {
        historyFilters = ActivityHistory.defaults();
        filter = "";
        $("#globalSearch").value = "";
        render();
    };
}
// Sort preferences are local UI settings and never reorder the JSON database.
const sortStoreKey = "applypilot:table-preferences:v1";
let tablePrefs = {};
try {
    tablePrefs = JSON.parse(localStorage.getItem(sortStoreKey) || "{}") || {};
} catch { }
const sortDefaults = {
    universities: "name",
    professors: "name",
    positions: "deadline",
    letters: "title",
    documents: "title",
    correspondence: "date",
    tasks: "due",
};
const descendingDefaults = new Set(["date"]);
function prefsFor(k) {
    return (
        tablePrefs[k] ||
        (tablePrefs[k] = {
            field: sortDefaults[k] || "title",
            direction: descendingDefaults.has(sortDefaults[k]) ? "desc" : "asc",
            status: "",
        })
    );
}
function savePrefs() {
    try {
        localStorage.setItem(sortStoreKey, JSON.stringify(tablePrefs));
    } catch { }
}
function sortableValue(k, c, x) {
    let v = x[c];
    if (c.endsWith("Id"))
        v = label(
            c === "universityId"
                ? "universities"
                : c === "professorId"
                    ? "professors"
                    : "positions",
            v,
        );
    if (c === "done") return x.done ? 1 : 0;
    if (c === "priority") return { Low: 1, Medium: 2, High: 3 }[v] || 0;
    if (
        c === "ranking" ||
        c === "fit" ||
        c === "applicationCost" ||
        c === "acceptanceRate"
    ) {
        let n = Number(String(v ?? "").replace(/[^\d.-]/g, ""));
        return Number.isFinite(n) ? n : null;
    }
    return v == null || String(v).trim() === "" ? null : String(v).trim();
}
const sortCollator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base",
});
function sortedRows(k, rows, p) {
    return rows
        .map((x, i) => ({ x, i }))
        .sort((a, b) => {
            let av = sortableValue(k, p.field, a.x),
                bv = sortableValue(k, p.field, b.x);
            if (av == null && bv == null) return a.i - b.i;
            if (av == null) return 1;
            if (bv == null) return -1;
            let cmp =
                typeof av === "number" && typeof bv === "number"
                    ? av - bv
                    : sortCollator.compare(String(av), String(bv));
            return (p.direction === "desc" ? -cmp : cmp) || a.i - b.i;
        })
        .map((v) => v.x);
}
function listing(k) {
    let cfg = meta[k],
        p = prefsFor(k);
    let cols =
        k === "universities"
            ? ["name", "country", "ranking", "funding"]
            : k === "professors"
                ? ["name", "universityId", "research", "status", "followUp"]
                : k === "positions"
                    ? ["title", "universityId", "degree", "deadline", "status"]
                    : k === "letters"
                        ? ["title", "professorId", "type", "status", "sentDate"]
                        : k === "documents"
                            ? ["title", "category", "version", "status"]
                            : k === "correspondence"
                                ? ["subject", "professorId", "direction", "date", "outcome"]
                                : ["title", "due", "priority", "done"];
    let allFields = cfg.fields.map((f) => [f[0], f[1]]);
    let statusField = cfg.fields.find(
        (f) =>
            f[0] === "status" ||
            f[0] === "priority" ||
            f[0] === "outcome" ||
            f[0] === "direction" ||
            f[0] === "category" ||
            f[0] === "degree" ||
            f[0] === "type",
    );
    let statusKey = statusField?.[0];
    let statusOptions = statusField?.[2]?.startsWith("options:")
        ? statusField[2].slice(8).split("|")
        : [];
    let items = db[k].filter(
        (x) =>
            (!p.status || String(x[statusKey] ?? "") === p.status) &&
            (Object.values(x).some((v) =>
                String(v ?? "")
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
            ) ||
                ["universityId", "professorId", "positionId"].some(
                    (id) =>
                        x[id] &&
                        label(
                            id === "universityId"
                                ? "universities"
                                : id === "professorId"
                                    ? "professors"
                                    : "positions",
                            x[id],
                        )
                            .toLowerCase()
                            .includes(filter.toLowerCase()),
                )),
    );
    items = sortedRows(k, items, p);
    return `<div class="toolbar"><input id="listSearch" aria-label="Search records" placeholder="⌕  Search ${cfg.name.toLowerCase()}..." value="${esc(filter)}"><button class="btn primary" data-add="${k}">＋ Add ${cfg.singular.toLowerCase()}</button></div><div class="sort-panel"><label class="sort-control">Sort by <select id="sortField" aria-label="Sort by field">${allFields.map(([key, title]) => `<option value="${esc(key)}" ${p.field === key ? "selected" : ""}>${esc(title)}</option>`).join("")}</select></label><button class="btn sort-direction" id="sortDirection" title="Reverse sort order" aria-label="Reverse sort order">${p.direction === "asc" ? "↑ Ascending" : "↓ Descending"}</button>${statusOptions.length ? `<label class="sort-control">Filter <select id="statusFilter" aria-label="Filter by ${esc(statusField[1])}"><option value="">All ${esc(statusField[1].toLowerCase())}</option>${statusOptions.map((o) => `<option value="${esc(o)}" ${p.status === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>` : ""}<button class="btn sort-reset" id="resetSort" title="Reset sorting and filter">↺ Reset</button><span class="sort-count">Showing ${items.length} of ${db[k].length}</span></div><div class="tablewrap">${items.length ? `<table><thead><tr>${cols.map((c) => `<th aria-sort="${p.field === c ? (p.direction === "asc" ? "ascending" : "descending") : "none"}"><button class="sort-header ${p.field === c ? "active" : ""}" data-sort="${esc(c)}" title="Sort by ${esc((cfg.fields.find((f) => f[0] === c) || [c, c])[1])}">${esc((cfg.fields.find((f) => f[0] === c) || [c, c])[1])}<span aria-hidden="true">${p.field === c ? (p.direction === "asc" ? " ▲" : " ▼") : " ↕"}</span></button></th>`).join("")}<th>Actions</th></tr></thead><tbody>${items.map((x) => `<tr>${cols.map((c) => `<td>${cell(k, c, x)}</td>`).join("")}<td class="actions"><button class="btn sm" data-edit="${k}:${esc(x.id)}">Edit</button>${k === "documents" ? `<button class="btn sm" data-attach="${esc(x.id)}">Attach file</button>${x.filePath ? `<button class="btn sm" data-openfile="${esc(x.filePath)}" data-filename="${esc(x.fileName)}">Open</button>` : ""}` : ""}<button class="btn sm danger" data-delete="${k}:${esc(x.id)}">Delete</button></td></tr>`).join("")}</tbody></table>` : empty(db[k].length ? "No matching records" : "Nothing here yet", db[k].length ? "Try clearing search or filters." : `Add your first ${cfg.singular.toLowerCase()} to get started.`)}</div><p class="muted small">${items.length} record${items.length === 1 ? "" : "s"} · Sorted view only · Changes save automatically</p>`;
}
function attachSortActions() {
    if (!meta[page] || page === "events") return;
    let k = page,
        p = prefsFor(k);
    const update = () => {
        savePrefs();
        render();
    };
    document.querySelectorAll("[data-sort]").forEach(
        (b) =>
        (b.onclick = () => {
            let f = b.dataset.sort;
            if (p.field === f) p.direction = p.direction === "asc" ? "desc" : "asc";
            else {
                p.field = f;
                p.direction = f === "date" || f === "sentDate" ? "desc" : "asc";
            }
            update();
        }),
    );
    let f = $("#sortField");
    if (f)
        f.onchange = () => {
            p.field = f.value;
            p.direction =
                f.value === "date" || f.value === "sentDate" ? "desc" : "asc";
            update();
        };
    let d = $("#sortDirection");
    if (d)
        d.onclick = () => {
            p.direction = p.direction === "asc" ? "desc" : "asc";
            update();
        };
    let st = $("#statusFilter");
    if (st)
        st.onchange = () => {
            p.status = st.value;
            update();
        };
    let reset = $("#resetSort");
    if (reset)
        reset.onclick = () => {
            tablePrefs[k] = {
                field: sortDefaults[k] || "title",
                direction: descendingDefaults.has(sortDefaults[k]) ? "desc" : "asc",
                status: "",
            };
            filter = "";
            update();
        };
}

function cell(kind, key, record) {
    const value = record[key];
    if (recordReferences[key]) return referenceButton(recordReferences[key], value);
    if (key === "done") return recordButton(kind, record.id, value ? "✓ Done" : "Open");
    if (value == null || value === "") return "—";
    const text = String(value);
    const content = key === "status" || key === "priority" ? pill(value)
        : esc(text.length > 130 ? text.slice(0, 130) + "…" : text);
    return recordButton(kind, record.id, content);
}
function calendar() {
    // Keep historical application deadlines in the calendar as well as current reminders.
    const agenda = ApplyPilotWorkspace.agenda(db, { includeInactivePositions: true });
    let first = new Date(year, month, 1),
        start = first.getDay(),
        days = new Date(year, month + 1, 0).getDate(),
        all = [];
    for (let i = 0; i < 42; i++) {
        let n = i - start + 1,
            dt = new Date(year, month, n),
            iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        const entries = agenda.filter(x => x.when === iso).map(x => {
            const title = (x.kind === "positions" ? "Deadline: " : x.kind === "tasks" ? "Task: " : "") + x.title;
            return `<button type="button" class="calendar-record" data-record="${x.kind}" data-id="${esc(x.id)}" title="${esc(title)}">${esc(title)}</button>`;
        });
        all.push(`<div class="day ${n < 1 || n > days ? "dim" : ""} ${iso === today() ? "today" : ""}">
            <button class="day-number" data-day="${iso}" aria-label="Add event for ${iso}">${dt.getDate()}</button>
            ${entries.slice(0, 3).join("")}
            ${entries.length > 3 ? `<details><summary>+${entries.length - 3} more</summary>${entries.slice(3).join("")}</details>` : ""}
        </div>`);
    }
    return `<div class="card"><div class="section-head"><div class="calendar-controls"><button class="btn sm" id="prevMonth" aria-label="Previous month">←</button><h2>${first.toLocaleString("en", { month: "long", year: "numeric" })}</h2><button class="btn sm" id="nextMonth" aria-label="Next month">→</button><button class="btn sm" id="thisMonth">Today</button></div><button class="btn primary" data-add="events">＋ New event</button></div><div class="calendar">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<div class="week">${d}</div>`).join("")}${all.join("")}</div></div><p class="muted small">Select a day number to add an event, or select a calendar entry to view its details.</p>`;
}
function pipeline() {
    let groups = [
        ["Interested", "Preparing"],
        ["Applied"],
        ["Interview"],
        ["Offer", "Rejected", "Withdrawn"],
    ];
    return `<div class="section-head"><span class="muted">Your opportunities grouped by application stage</span><button class="btn primary" data-add="positions">＋ Add position</button></div><div class="kanban">${groups
        .map(
            (g, i) =>
                `<div class="lane"><h3>${icon(["search", "correspondence", "professors", "tasks"][i])} ${["Exploring", "Applied", "Interviewing", "Decisions"][i]} · ${db.positions.filter((x) => g.includes(x.status || "Interested")).length}</h3>${db.positions
                    .filter((x) => g.includes(x.status || "Interested"))
                    .map(
                        (x) =>
                            `<div class="ticket">${recordButton("positions", x.id, esc(recordTitle(x)))}<small>${referenceButton("universities", x.universityId)}</small><small>${esc(x.deadline ? "Due " + x.deadline : "No deadline")}</small><div style="margin-top:10px">${pill(x.status || "Interested")}</div></div>`,
                    )
                    .join("")}</div>`,
        )
        .join("")}</div>`;
}
function settings() {
    const web = window.api.platform === "web";
    const storage = web
        ? "This browser stores your records and attachments for this site. Export a JSON backup before clearing site data or moving to another browser."
        : "Your records are stored locally in a JSON file in your computer's application data folder. Export a backup any time.";
    const themes = ApplyPilotThemes.options.map(([id, name]) => `
        <label class="theme-option">
            <span class="theme-preview" data-theme="${id}" aria-hidden="true">
                <span class="preview-nav"></span><span class="preview-banner"></span>
                <span class="preview-stat"></span><span class="preview-stat"></span><span class="preview-stat"></span>
            </span>
            <span class="theme-label">${name}<input type="radio" name="theme" value="${id}" ${document.documentElement.dataset.theme === id ? "checked" : ""}></span>
        </label>`).join("");
    return `<section class="card appearance" aria-labelledby="themeTitle">
        <h2 id="themeTitle">Theme</h2>
        <p class="muted small">Changes apply immediately and are saved on this device.</p>
        <div class="theme-options" role="radiogroup" aria-labelledby="themeTitle">${themes}</div>
    </section>
    <div class="grid two"><div class="card"><h2>Backup your data</h2><p class="muted">${storage}</p><button class="btn primary" id="export">Export JSON backup</button> <button class="btn" id="import">Import JSON backup</button> <button class="btn primary" id="mergeJson">Merge JSON files</button><p class="muted small">Import replaces existing data. Merge adds new records, skips matching records, and preserves your current settings. A database backup is created automatically before saving.</p></div><div class="card"><h2>Privacy & storage</h2><p>Your name for letter templates</p><input id="yourName" placeholder="Full name" value="${esc(db.settings?.yourName || "")}"><button class="btn" id="saveYourName">Save name</button><p class="muted">Your application data stays on this device.</p><p class="muted small">ApplyPilot ${esc(appVersion)} · ${web ? "Web · IndexedDB" : "Electron + JavaScript · JSON"}</p></div></div>`;
}
let detailTrail = [];
let detailOpener;
const checklistDetails = {
    singular: "Checklist item",
    fields: [
        ["title", "Requirement", "text", true],
        ["positionId", "Related position", "positions"],
        ["done", "Completed", "checkbox"],
    ],
};

function detailValue(type, value) {
    if (Object.values(recordReferences).includes(type)) return referenceButton(type, value);
    if (value == null || value === "") return "—";
    if (type === "checkbox" || typeof value === "boolean") return value ? "Yes" : "No";
    if (type === "rich") return safeHtml(value);
    if (type === "url" || type === "email") {
        const url = externalUrl(type === "email" ? "mailto:" + encodeURIComponent(value) : value);
        if (url) return `<a href="${esc(url)}" data-external>${esc(value)}</a>`;
    }
    return esc(typeof value === "object" ? JSON.stringify(value, null, 2) : value);
}

function showRecord(kind, id, opener) {
    const checklist = kind === "checklistItems";
    const positionId = checklist ? checklistPositionId() : undefined;
    const record = checklist
        ? { title: id, positionId, done: db.checklistItems.some((item) => item.positionId === positionId && item.title === id && item.done) }
        : db[kind]?.find((item) => String(item.id) === id);
    if (!record) return;
    let dialog = $("#recordDetails");
    if (!dialog) {
        detailOpener = opener;
        $("#modalRoot").innerHTML = '<dialog id="recordDetails" class="modal details-dialog" aria-labelledby="recordDetailsTitle"></dialog>';
        dialog = $("#recordDetails");
        dialog.oncancel = (event) => {
            event.preventDefault();
            closeModal();
        };
        dialog.onclick = (event) => {
            if (event.target === dialog) closeModal();
        };
    }
    detailTrail.push([kind, id]);
    const config = checklist ? checklistDetails : meta[kind];
    const fields = [...config.fields];
    const used = new Set([...fields.map(([key]) => key), "id", "preview", "fileName", "filePath", "createdAt"]);
    for (const key of Object.keys(record)) {
        if (!used.has(key)) fields.push([key, key.replace(/([a-z])([A-Z])/g, "$1 $2"), "text", true]);
    }
    if (record.createdAt) fields.push(["createdAt", "Created at"]);
    const attachment = kind === "documents" && (record.fileName || record.filePath);
    dialog.innerHTML = `<div class="details-panel">
        <div class="modalheader"><div><div class="eyebrow">${config.singular}</div><h2 id="recordDetailsTitle">${esc(recordTitle(record))}</h2></div><button type="button" class="close" id="closeDetails" aria-label="Close details">×</button></div>
        <div class="modalbody"><dl class="formgrid record-details">${fields.map(([key, name, type, full]) => `<div class="field ${full ? "full" : ""}"><dt>${esc(name)}</dt><dd class="${type === "rich" ? "record-rich" : ""}">${detailValue(type, record[key])}</dd></div>`).join("")}
        ${attachment ? `<div class="field full"><dt>Attachment</dt><dd>${esc(record.fileName || record.filePath)}</dd></div>` : ""}</dl></div>
        <div class="modalfooter">
            ${detailTrail.length > 1 ? '<button class="btn" id="recordBack">← Back</button>' : ""}
            ${kind === "letters" ? '<button class="btn" id="detailsLetterPreview">Preview merged letter</button>' : ""}
            ${attachment && record.filePath ? `<button class="btn" data-openfile="${esc(record.filePath)}" data-filename="${esc(record.fileName)}">Open attachment</button>` : ""}
            ${checklist ? "" : `<button class="btn" id="detailsEdit">Edit ${config.singular.toLowerCase()}</button>`}
        </div>
    </div>`;
    $("#closeDetails").onclick = closeModal;
    if ($("#recordBack")) $("#recordBack").onclick = () => {
        detailTrail.pop();
        showRecord(...detailTrail.pop());
    };
    if ($("#detailsLetterPreview")) $("#detailsLetterPreview").onclick = () => previewLetter(record);
    if ($("#detailsEdit")) $("#detailsEdit").onclick = () => {
        closeModal();
        modal(kind, record.id);
        $("#recordForm input, #richEditor")?.focus();
    };
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("#closeDetails").focus({ preventScroll: true });
}

function externalUrl(value) {
    try {
        const url = new URL(value);
        if (["http:", "https:", "mailto:"].includes(url.protocol)) return url.href;
    } catch { }
    return "";
}

function previewLetter(record) {
    window.api.previewLetter(safeHtml(renderLetter(record)))
        .catch((e) => toast("Unable to open preview: " + e.message));
}

function fieldHtml(f, val) {
    let [key, name, type = "text", full, required = key === "name" || key === "title"] = f,
        v = val ?? "",
        attrs = `name="${key}" id="f_${key}"`,
        input = "";
    if (type.startsWith("options:"))
        input = `<select ${attrs}><option value="">Select...</option>${type
            .slice(8)
            .split("|")
            .map(
                (a) =>
                    `<option value="${esc(a)}" ${v === a ? "selected" : ""}>${esc(a)}</option>`,
            )
            .join("")}</select>`;
    else if (["universities", "professors", "positions"].includes(type))
        input = `<select ${attrs}><option value="">None</option>${db[type].map((x) => `<option value="${esc(x.id)}" ${v === x.id ? "selected" : ""}>${esc(x.name || x.title)}</option>`).join("")}</select>`;
    else if (type === "textarea")
        input = `<textarea ${attrs}>${esc(v)}</textarea>`;
    else if (type === "rich")
        input = `<div class="editor-tools"><button type="button" data-format="bold"><b>B</b></button><button type="button" data-format="italic"><i>I</i></button><button type="button" data-format="underline"><u>U</u></button><button type="button" data-format="insertUnorderedList">• List</button><button type="button" id="insertVars">Insert variables</button></div><div id="richEditor" class="editor" contenteditable="true" aria-label="Letter body"></div>`;
    else if (type === "checkbox")
        input = `<input ${attrs} type="checkbox" ${v ? "checked" : ""}>`;
    else
        input = `<input ${attrs} type="${type}" value="${esc(v)}" ${required ? "required" : ""}>`;
    return `<div class="field ${full ? "full" : ""}"><label for="${type === "rich" ? "richEditor" : "f_" + key}">${esc(name)}${required ? ' <span class="required" aria-hidden="true">*</span>' : ""}</label>${input}</div>`;
}
function modal(k, id = null, preset = {}) {
    let cfg = meta[k],
        item = id == null ? null : db[k].find((x) => String(x.id) === String(id)),
        v = { ...preset, ...item };
    const opener = document.activeElement;
    $("#modalRoot").innerHTML =
        `<dialog id="editDialog" class="modal" aria-labelledby="editTitle"><div class="modalheader"><div><div class="eyebrow">YOUR APPLICATION WORKSPACE</div><h2 id="editTitle">${item ? "Edit" : "New"} ${cfg.singular.toLowerCase()}</h2><p>Keep the details that move your journey forward. * Required</p></div><button class="close" id="closeModal" aria-label="Close editor">×</button></div><form id="recordForm"><div class="modalbody"><div class="formgrid">${cfg.fields.map((f) => fieldHtml(f, v[f[0]])).join("")}</div></div><div class="modalfooter">${k === "letters" ? '<button class="btn" type="button" id="previewLetter">Preview merged letter</button><button class="btn" type="button" id="emailDraft">Open in email app</button>' : ""}<button class="btn" type="button" id="cancelModal">Cancel</button><button class="btn primary" type="submit">${item ? "Save changes" : "Create " + cfg.singular.toLowerCase()}</button></div></form></dialog>`;
    activateDialog($("#editDialog"), opener);
    if (k === "letters") {
        $("#richEditor").innerHTML = safeHtml(v.body || "");
        document.querySelectorAll("[data-format]").forEach(
            (b) =>
            (b.onclick = () => {
                document.execCommand(b.dataset.format, false, null);
                $("#richEditor").focus();
            }),
        );
        $("#previewLetter").onclick = () => {
            let p = {
                ...v,
                body: safeHtml($("#richEditor").innerHTML),
                professorId: $("#f_professorId").value,
                positionId: $("#f_positionId").value,
            };
            previewLetter(p);
        };
        $("#emailDraft").onclick = () => {
            let professor = db.professors.find(
                (x) => x.id === $("#f_professorId").value,
            ),
                p = {
                    body: safeHtml($("#richEditor").innerHTML),
                    professorId: $("#f_professorId").value,
                    positionId: $("#f_positionId").value,
                };
            let body = document.createElement("div");
            body.innerHTML = renderLetter(p);
            let mail =
                "mailto:" +
                encodeURIComponent(professor?.email || "") +
                "?subject=" +
                encodeURIComponent($("#f_subject").value) +
                "&body=" +
                encodeURIComponent(body.innerText);
            window.api.open(mail);
        };
        $("#insertVars").onclick = () => {
            document.execCommand("insertText", false, "{{professor_name}}");
            $("#richEditor").focus();
        };
        let template = $("#f_template");
        if (template)
            template.onchange = () => {
                if (
                    template.value !== "Custom" &&
                    (!$("#richEditor").textContent.trim() ||
                        confirm("Replace the current letter with this template?"))
                ) {
                    $("#richEditor").innerHTML = safeHtml(letterTemplate(template.value));
                }
            };
    }
    $("#closeModal").onclick = $("#cancelModal").onclick = closeModal;
    $("#recordForm").onsubmit = async (e) => {
        e.preventDefault();
        const submit = e.target.querySelector('[type="submit"]');
        submit.disabled = true;
        const submitLabel = submit.textContent;
        submit.textContent = "Saving…";
        let obj = {
            ...v,
            id: item?.id ?? uid(),
            createdAt: v.createdAt || new Date().toISOString(),
        };
        for (let f of cfg.fields) {
            let [key, , type = "text"] = f;
            obj[key] =
                type === "rich"
                    ? safeHtml($("#richEditor").innerHTML)
                    : type === "checkbox"
                        ? $("#f_" + key).checked
                        : $("#f_" + key).value;
        }
        if (k === "letters") obj.preview = renderLetter(obj);
        const records = db[k];
        db[k] = item ? records.map((record) => record === item ? obj : record) : [...records, obj];
        if (!await persist()) {
            db[k] = records;
            submit.disabled = false;
            submit.textContent = submitLabel;
            return;
        }
        closeModal();
        render();
        toast(cfg.singular + " saved");
    };
}
function safeHtml(html) {
    let t = document.createElement("template");
    t.innerHTML = html;
    const allowed = new Set([
        "B",
        "I",
        "U",
        "STRONG",
        "EM",
        "P",
        "BR",
        "DIV",
        "UL",
        "OL",
        "LI",
        "BLOCKQUOTE",
        "SPAN",
    ]);
    function clean(node) {
        for (let child of [...node.childNodes]) {
            if (child.nodeType === 1) {
                if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "svg", "math"].includes(child.tagName)) {
                    child.remove();
                    continue;
                }
                clean(child);
                if (!allowed.has(child.tagName)) {
                    child.replaceWith(...child.childNodes);
                    continue;
                }
                for (let a of [...child.attributes]) child.removeAttribute(a.name);
            } else if (child.nodeType !== 3) child.remove();
        }
    }
    clean(t.content);
    return t.innerHTML;
}
let modalOpener;
function activateDialog(dialog, opener) {
    if (!modalOpener) modalOpener = opener;
    dialog.oncancel = event => { event.preventDefault(); closeModal(); };
    dialog.showModal();
    (dialog.querySelector('input, select, textarea, [contenteditable="true"], .quick-choice') || dialog.querySelector(".close"))?.focus();
}
function closeModal() {
    $("#recordDetails")?.close();
    $("#editDialog")?.close();
    $("#quickDialog")?.close();
    $("#modalRoot").innerHTML = "";
    detailTrail = [];
    if (detailOpener?.isConnected) detailOpener.focus();
    detailOpener = undefined;
    if (modalOpener?.isConnected) modalOpener.focus();
    else if (modalOpener) $("#quickAdd").focus();
    modalOpener = undefined;
}
document.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-record], [data-openfile], [data-external]");
    if (!target) return;
    if (target.dataset.record) showRecord(target.dataset.record, target.dataset.id, target);
    else if (target.hasAttribute("data-external")) {
        event.preventDefault();
        await window.api.open(target.href);
    } else {
        try {
            await window.api.openFile(target.dataset.openfile, target.dataset.filename);
        } catch (e) {
            alert(e.message);
        }
    }
});
function attachActions() {
    if (page === "sheets") ApplyPilotSheetView.mount($("#sheets"), db, {
        esc, uid, toast, persist, icon, activateDialog, closeModal,
    });
    document.querySelectorAll("[data-agenda]").forEach(button => {
        button.onclick = () => {
            agendaView = button.dataset.agenda;
            render();
            document.querySelector(`[data-agenda="${agendaView}"]`).focus();
        };
    });
    attachSortActions();
    attachHistoryActions();
    document
        .querySelectorAll("[data-page]")
        .forEach((x) => (x.onclick = () => setPage(x.dataset.page)));
    document
        .querySelectorAll("[data-add]")
        .forEach((x) => (x.onclick = () => modal(x.dataset.add)));
    document.querySelectorAll("[data-edit]").forEach(
        (x) =>
        (x.onclick = () => {
            const separator = x.dataset.edit.indexOf(":");
            const k = x.dataset.edit.slice(0, separator), id = x.dataset.edit.slice(separator + 1);
            modal(k, id);
        }),
    );
    document.querySelectorAll("[data-delete]").forEach(
        (x) =>
        (x.onclick = async () => {
            const separator = x.dataset.delete.indexOf(":");
            const k = x.dataset.delete.slice(0, separator), id = x.dataset.delete.slice(separator + 1);
            if (!confirm("Delete this record? This cannot be undone.")) return;
            const records = db[k];
            db[k] = records.filter((y) => String(y.id) !== id);
            if (!await persist()) {
                db[k] = records;
                return;
            }
            render();
            toast("Record deleted");
        }),
    );
    let s = $("#listSearch");
    if (s)
        s.oninput = () => {
            filter = s.value;
            let pos = s.selectionStart;
            render();
            let n = $("#listSearch");
            n.focus();
            n.setSelectionRange(pos, pos);
        };
    if ($("#prevMonth")) {
        $("#prevMonth").onclick = () => {
            month--;
            if (month < 0) {
                month = 11;
                year--;
            }
            render();
        };
        $("#nextMonth").onclick = () => {
            month++;
            if (month > 11) {
                month = 0;
                year++;
            }
            render();
        };
        $("#thisMonth").onclick = () => {
            let d = new Date();
            month = d.getMonth();
            year = d.getFullYear();
            render();
        };
        document
            .querySelectorAll("[data-day]")
            .forEach(
                (x) =>
                    (x.onclick = () => modal("events", null, { date: x.dataset.day })),
            );
    }
    if (page === "documents") attachDocumentActions();
    if (page === "checklists") attachChecklistActions();
    if (page === "comparison") attachComparisonActions();
    if (page === "settings") {
        $(".theme-options").onchange = event => {
            if (!ApplyPilotThemes.select(event.target.value))
                toast("Theme applied for this session only. Local storage is unavailable.");
        };
    }
    if ($("#saveYourName"))
        $("#saveYourName").onclick = async () => {
            const previous = db.settings;
            db.settings = { ...previous, yourName: $("#yourName").value.trim() };
            if (await persist()) toast("Name saved");
            else db.settings = previous;
        };
    if ($("#mergeJson"))
        $("#mergeJson").onclick = async () => {
            try {
                const p = await window.api.mergePreview();
                if (!p) return;
                const lines = Object.entries(p.stats)
                    .filter(([k, v]) => v.added || v.matched)
                    .map(([k, v]) => `${k}: ${v.added} new, ${v.matched} existing`)
                    .join("\n");
                const ok = confirm(
                    `Merge from ${p.fileName}?\n\n${lines || "No changes"}\n\nTotal: ${p.totals.added} new records, ${p.totals.matched} duplicates skipped.\n${p.totals.renamed} IDs assigned or changed.\n\nExisting records will not be overwritten. Settings are kept. A backup is created before saving.\n\nContinue?`,
                );
                if (!ok) {
                    await window.api.mergeCancel();
                    return;
                }
                db = await window.api.mergeCommit();
                render();
                toast(
                    `Merge completed: ${p.totals.added} added, ${p.totals.matched} skipped`,
                );
            } catch (e) {
                await window.api.mergeCancel();
                alert("Unable to merge JSON: " + e.message);
            }
        };
    if ($("#export")) {
        $("#export").onclick = async () => {
            try {
                if (await window.api.export(db)) toast("Backup exported");
            } catch (e) {
                toast("Export failed: " + e.message);
            }
        };
        $("#import").onclick = async () => {
            if (!confirm("Replace ALL existing records with the imported backup?"))
                return;
            try {
                let d = await window.api.import();
                if (d) {
                    db = d;
                    render();
                    toast("Backup imported");
                }
            } catch (e) {
                alert("Invalid backup: " + e.message);
            }
        };
    }
}
function letterTemplate(kind) {
    const samples = {
        "First contact":
            "<p>Dear Professor {{professor_name}},</p><p>I am writing to express my interest in your research at {{university_name}} and potential opportunities related to {{position_title}}.</p><p>My academic background and research experience align with your work. I would appreciate the opportunity to discuss possible supervision or available positions.</p><p>Thank you for your time and consideration.</p><p>Best regards,<br>{{your_name}}</p>",
        "Follow-up":
            "<p>Dear Professor {{professor_name}},</p><p>I hope you are doing well. I am following up on my previous email regarding {{position_title}} at {{university_name}}.</p><p>I remain interested in the opportunity and would be grateful for any updates.</p><p>Best regards,<br>{{your_name}}</p>",
        "Thank you":
            "<p>Dear Professor {{professor_name}},</p><p>Thank you for your time and for discussing {{position_title}} with me. I enjoyed learning more about the research at {{university_name}}.</p><p>Best regards,<br>{{your_name}}</p>",
        "Interview reply":
            "<p>Dear Professor {{professor_name}},</p><p>Thank you for the interview invitation regarding {{position_title}}. I appreciate the opportunity and look forward to speaking with you.</p><p>Best regards,<br>{{your_name}}</p>",
    };
    return samples[kind] || "";
}
function renderLetter(letter) {
    let professor = db.professors.find((x) => x.id === letter.professorId),
        position = db.positions.find((x) => x.id === letter.positionId),
        university = db.universities.find(
            (x) => x.id === (position?.universityId || professor?.universityId),
        );
    let vars = {
        professor_name: professor?.name || "[Professor]",
        university_name: university?.name || "[University]",
        position_title: position?.title || "[Position]",
        your_name: db.settings?.yourName || "[Your name]",
    };
    return (letter.body || "").replace(/\{\{(\w+)\}\}/g, (_, k) =>
        esc(vars[k] ?? "{{" + k + "}}"),
    );
}
function comparison() {
    let ids = (db.settings?.comparisonIds || []).filter((id) =>
        db.universities.some((x) => x.id === id),
    );
    let rows = [
        "country",
        "city",
        "ranking",
        "tuition",
        "applicationFee",
        "funding",
        "scholarship",
        "language",
        "deadline",
        "acceptanceRate",
    ];
    return `<div class="card"><h2>Compare up to four universities</h2><p class="muted">Choose universities to compare side by side. Values are your own records; no live rankings are fetched.</p><div class="toolbar">${Array.from({ length: 4 }, (_, i) => `<select class="compare-select" data-slot="${i}"><option value="">Select university ${i + 1}</option>${db.universities.map((u) => `<option value="${esc(u.id)}" ${ids[i] === u.id ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select>`).join("")}</div><div class="tablewrap"><table><thead><tr><th>Attribute</th>${ids.map((id) => `<th>${referenceButton("universities", id)}</th>`).join("")}</tr></thead><tbody>${rows.map((k) => `<tr><th>${esc(k.replace(/[A-Z]/g, (m) => " " + m).replace(/^./, (m) => m.toUpperCase()))}</th>${ids.map((id) => `<td>${recordButton("universities", id, esc(db.universities.find((x) => x.id === id)?.[k] || "—"))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}
function attachComparisonActions() {
    document.querySelectorAll(".compare-select").forEach(
        (el) =>
        (el.onchange = async () => {
            const previous = db.settings;
            const comparisonIds = [
                ...document.querySelectorAll(".compare-select"),
            ]
                .map((x) => x.value)
                .filter(Boolean)
                .filter((x, i, a) => a.indexOf(x) === i);
            db.settings = { ...previous, comparisonIds };
            if (!await persist()) db.settings = previous;
            render();
        }),
    );
}
function checklistPositionId() {
    const selected = db.settings?.checklistPosition;
    return db.positions.some((position) => position.id === selected) ? selected : db.positions[0]?.id;
}
function checklists() {
    let selected = checklistPositionId();
    let position = db.positions.find((x) => x.id === selected),
        required = (
            position?.documentsRequired ||
            "CV\nStatement of purpose\nTranscripts\nRecommendation letters"
        )
            .split(/\n/)
            .map((x) => x.trim())
            .filter(Boolean);
    let records = db.checklistItems.filter((x) => x.positionId === selected);
    let names = [...new Set([...required, ...records.map((x) => x.title)])];
    let completed = names.filter((n) =>
        records.some((x) => x.title === n && x.done),
    ).length;
    return `<div class="card"><div class="section-head"><h2>Application document checklist</h2><select id="checkPosition">${db.positions.map((x) => `<option value="${esc(x.id)}" ${x.id === selected ? "selected" : ""}>${esc(x.title)}</option>`).join("")}</select></div>${position ? `<p class="muted">${completed} of ${names.length} complete · ${referenceButton("positions", selected)} · Customize the required document list in the position editor.</p><div class="progress"><div style="width:${names.length ? (100 * completed) / names.length : 0}%"></div></div>${names.map((n) => `<div class="row"><span><input type="checkbox" class="check-item" data-name="${esc(n)}" aria-label="${esc(n)}" ${records.some((x) => x.title === n && x.done) ? "checked" : ""}> &nbsp; ${recordButton("checklistItems", n, esc(n))}</span>${records.some((x) => x.title === n && x.done) ? pill("Completed") : pill("Pending")}</div>`).join("")}<div class="toolbar" style="margin-top:16px"><input id="newChecklistName" placeholder="Add custom requirement"><button class="btn" id="addChecklist">Add item</button></div>` : empty("No positions yet", "Create a position to manage its document checklist.")}</div>`;
}
function attachChecklistActions() {
    let selector = $("#checkPosition");
    if (selector)
        selector.onchange = async () => {
            const previous = db.settings;
            db.settings = { ...previous, checklistPosition: selector.value };
            if (!await persist()) db.settings = previous;
            render();
        };
    document.querySelectorAll(".check-item").forEach(
        (el) =>
        (el.onchange = async () => {
            let id = checklistPositionId(),
                title = el.dataset.name,
                item = db.checklistItems.find(
                    (x) => x.positionId === id && x.title === title,
                );
            const previous = db.checklistItems;
            db.checklistItems = item
                ? previous.map((record) => record === item ? { ...item, done: el.checked } : record)
                : [...previous, {
                    id: uid(),
                    positionId: id,
                    title,
                    done: el.checked,
                }];
            if (!await persist()) db.checklistItems = previous;
            render();
        }),
    );
    if ($("#addChecklist"))
        $("#addChecklist").onclick = async () => {
            let title = $("#newChecklistName").value.trim(),
                id = checklistPositionId();
            if (
                !title ||
                db.checklistItems.some((x) => x.positionId === id && x.title === title)
            )
                return;
            const previous = db.checklistItems;
            db.checklistItems = [...previous, { id: uid(), positionId: id, title, done: false }];
            if (!await persist()) {
                db.checklistItems = previous;
                return;
            }
            render();
        };
}
function analytics() {
    let positions = db.positions,
        emails = db.correspondence,
        applied = positions.filter((x) =>
            ["Applied", "Interview", "Offer", "Rejected"].includes(x.status),
        ),
        replies = emails.filter((x) => x.direction === "Incoming"),
        cost = positions.reduce((s, x) => s + (Number(x.applicationCost) || 0), 0);
    let groups = [
        "Interested",
        "Preparing",
        "Applied",
        "Interview",
        "Offer",
        "Rejected",
        "Withdrawn",
    ];
    return `<div class="grid stats">${[
        [icon("positions"), positions.length, "Opportunities"],
        [icon("pipeline"), applied.length, "Applications"],
        [icon("correspondence"), replies.length, "Incoming messages"],
        [
            icon("analytics"),
            cost.toLocaleString(),
            "Recorded application costs (mixed currencies)",
        ],
    ]
        .map(
            (x) =>
                `<div class="card stat"><div class="bubble">${x[0]}</div><strong>${x[1]}</strong><p>${x[2]}</p></div>`,
        )
        .join(
            "",
        )}</div><div class="card"><h2>Application stage distribution</h2><p class="muted">Counts reflect the statuses you have entered.</p>${groups
            .map((g) => {
                let n = positions.filter((x) => x.status === g).length;
                return `<div class="row"><span>${esc(g)}</span><div style="width:55%"><div class="progress"><div style="width:${positions.length ? (100 * n) / positions.length : 0}%"></div></div></div><b>${n}</b></div>`;
            })
            .join(
                "",
            )}</div><div class="notice" style="margin-top:15px">Financial totals are indicative only. Enter costs in one currency for meaningful totals. An incoming email is not necessarily a positive reply.</div>`;
}
function attachDocumentActions() {
    let wrap = $("#documentExtras");
    if (!wrap) {
        let table = $(".tablewrap");
        if (!table) return;
        const storage = window.api.platform === "web" ? "this browser" : "ApplyPilot’s application-data folder";
        table.insertAdjacentHTML(
            "beforebegin",
            `<div class="notice" id="documentExtras" style="margin-bottom:12px">Attachments are stored in ${storage}. Keep a copy of the original files. JSON backups include attachment metadata.</div>`,
        );
    }
    document.querySelectorAll("[data-attach]").forEach(
        (b) =>
        (b.onclick = async () => {
            const doc = db.documents.find((x) => String(x.id) === b.dataset.attach);
            if (!doc) return;
            try {
                let result = await window.api.attachFile(doc.id);
                if (result) {
                    const previous = db.documents;
                    db.documents = previous.map((record) => record === doc
                        ? { ...doc, fileName: result.name, filePath: result.relativePath }
                        : record);
                    if (!await persist()) {
                        db.documents = previous;
                        return;
                    }
                    render();
                    toast("File attached");
                }
            } catch (e) {
                alert("Attachment failed: " + e.message);
            }
        }),
    );
}
let lastReminderKeys = new Set();
async function checkReminders() {
    let now = new Date(),
        day =
            now.getFullYear() +
            "-" +
            String(now.getMonth() + 1).padStart(2, "0") +
            "-" +
            String(now.getDate()).padStart(2, "0");
    let reminders = [
        ...db.events
            .filter((x) => x.date === day)
            .map((x) => ({ id: x.id, title: "Today: " + x.title })),
        ...db.positions
            .filter((x) => x.deadline === day)
            .map((x) => ({ id: x.id, title: "Application deadline: " + x.title })),
        ...db.professors
            .filter((x) => x.followUp === day)
            .map((x) => ({ id: x.id, title: "Follow up with " + x.name })),
        ...db.correspondence
            .filter((x) => x.nextFollowUp === day)
            .map((x) => ({ id: x.id, title: "Email follow-up: " + x.subject })),
        ...db.tasks
            .filter((x) => !x.done && x.due === day)
            .map((x) => ({ id: x.id, title: "Task due: " + x.title })),
    ];
    for (let r of reminders) {
        let key = day + ":" + r.id;
        if (lastReminderKeys.has(key)) continue;
        lastReminderKeys.add(key);
        const delivered = await window.api.notify(
            r.title,
            "Open ApplyPilot to review this reminder.",
        );
        if (delivered === false) toast(r.title);
    }
}

$("#quickAdd").onclick = () => {
    const opener = document.activeElement;
    $("#modalRoot").innerHTML = `<dialog id="quickDialog" class="modal quick-dialog" aria-labelledby="quickTitle"><div class="modalheader"><div><div class="eyebrow">A LITTLE MOMENTUM</div><h2 id="quickTitle">What’s your next step?</h2><p>Add something to your workspace.</p></div><button class="close" id="closeModal" aria-label="Close quick add">×</button></div><div class="modalbody quick-grid">${["universities", "professors", "positions", "tasks", "letters", "events", "correspondence", "documents"].map(k => `<button class="quick-choice" data-quick="${k}">${icon(k)}<span>${meta[k].singular}</span></button>`).join("")}</div></dialog>`;
    activateDialog($("#quickDialog"), opener);
    $("#closeModal").onclick = closeModal;
    document.querySelectorAll("[data-quick]").forEach(x => x.onclick = () => {
        $("#quickDialog").close();
        modal(x.dataset.quick);
    });
};
$("#searchForm").onsubmit = event => {
    event.preventDefault();
    const query = $("#globalSearch").value.trim();
    if (!query) return;
    filter = query;
    page = "search";
    render();
    $("#content").focus();
};
$("#globalSearch").onkeydown = event => {
    if (event.key === "Enter" && (event.isComposing || event.keyCode === 229)) event.preventDefault();
};
function closeNavigation(restoreFocus = true) {
    if (!document.body.classList.contains("nav-open")) return;
    document.body.classList.remove("nav-open");
    $("#sidebar").removeAttribute("role");
    $("#sidebar").removeAttribute("aria-modal");
    $(".workspace").inert = false;
    $("#menuToggle").setAttribute("aria-expanded", "false");
    if (restoreFocus) $("#menuToggle").focus();
}
$("#menuToggle").onclick = () => {
    document.body.classList.add("nav-open");
    $("#sidebar").setAttribute("role", "dialog");
    $("#sidebar").setAttribute("aria-modal", "true");
    $(".workspace").inert = true;
    $("#menuToggle").setAttribute("aria-expanded", "true");
    $("#closeNav").focus();
};
$("#closeNav").onclick = () => closeNavigation();
window.matchMedia("(max-width: 760px)").addEventListener("change", event => {
    if (!event.matches) closeNavigation(false);
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        if (document.body.classList.contains("nav-open")) closeNavigation();
        else if (!$("#modalRoot dialog[open]")) closeModal();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !$("#modalRoot dialog[open]") && !document.body.classList.contains("nav-open")) {
        event.preventDefault();
        $("#globalSearch").focus();
        $("#globalSearch").select();
    }
    if (event.key === "Tab" && document.body.classList.contains("nav-open")) {
        const controls = [...$("#sidebar").querySelectorAll("button")].filter(x => x.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
});
$("#searchIcon").innerHTML = icon("search");
$("#settingsIcon").innerHTML = icon("settings");
$("#menuToggle").innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
$("#workspaceDate").dateTime = today();
$("#workspaceDate").textContent = new Date().toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
(async () => {
    [db, appVersion] = await Promise.all([window.api.load(), window.api.getVersion()]);
    for (let k of ApplyPilotData.COLLECTIONS)
        if (!Array.isArray(db[k])) db[k] = [];
    $("#footerVersion").textContent = appVersion;
    render();
    checkReminders();
    setInterval(checkReminders, 60000);
})().catch((error) => {
    $("#content").textContent = "ApplyPilot could not load your data: " + error.message;
    $("#quickAdd").disabled = true;
    $("#globalSearch").disabled = true;
});
