/* Shared, side-effect-free workspace projections. No records are changed here. */
(function (root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.ApplyPilotWorkspace = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    function localDate(date = new Date()) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    }
    function agenda(db, { includeInactivePositions = false } = {}) {
        const rows = [];
        const add = (kind, records, field, type, prefix = "") => {
            for (const record of records || []) {
                const when = record[field];
                if (typeof when !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(when)) continue;
                rows.push({ id: record.id, kind, title: prefix + (record.name || record.title || record.subject || "Untitled"), when, type: type || record.type || "Event" });
            }
        };
        add("events", db.events, "date");
        add("positions", (db.positions || []).filter(x => includeInactivePositions || !["Applied", "Interview", "Offer", "Rejected", "Withdrawn"].includes(x.status)), "deadline", "Deadline");
        add("tasks", (db.tasks || []).filter(x => !x.done), "due", "Task");
        add("professors", db.professors, "followUp", "Follow-up", "Follow up: ");
        add("letters", db.letters, "followUp", "Follow-up", "Letter follow-up: ");
        add("correspondence", db.correspondence, "nextFollowUp", "Follow-up", "Email follow-up: ");
        return rows.sort((a, b) => a.when.localeCompare(b.when) || a.title.localeCompare(b.title));
    }
    function search(db, query, kinds) {
        const words = String(query).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        if (!words.length) return [];
        return kinds.flatMap(kind => (db[kind] || []).filter(record => {
            const values = Object.entries(record).filter(([key, value]) => !/^(id|preview|filePath|createdAt)$|Id$/.test(key) && typeof value === "string")
                .map(([, value]) => value.replace(/<[^>]*>/g, " "));
            for (const [key, collection] of [["universityId", "universities"], ["professorId", "professors"], ["positionId", "positions"]]) {
                const linked = (db[collection] || []).find(x => x.id === record[key]);
                if (linked) values.push(linked.name || linked.title || "");
            }
            const haystack = values.join(" ").toLocaleLowerCase();
            return words.every(word => haystack.includes(word));
        }).map(record => ({ kind, record })));
    }
    return { localDate, agenda, search };
});
