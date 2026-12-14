const { test } = require("node:test");
const assert = require("node:assert/strict");
const { agenda, search, localDate } = require("./workspace");

test("local day uses calendar fields instead of the UTC date", () => {
    const date = { getFullYear: () => 2026, getMonth: () => 10, getDate: () => 22, toISOString: () => "2026-11-21T21:00:00Z" };
    assert.equal(localDate(date), "2026-11-22");
});

test("agenda keeps overdue reminders, includes every follow-up source and sorts by date", () => {
    const db = {
        events: [{ id: "e", title: "Interview", date: "2026-12-01", type: "Interview" }],
        tasks: [{ id: "done", title: "Finished", due: "2026-11-20", done: true }, { id: "todo", title: "CV", due: "2026-11-20" }],
        positions: [{ id: "open", title: "PhD", deadline: "2026-11-25", status: "Preparing" }, { id: "closed", deadline: "2026-11-21", status: "Offer" }],
        professors: [{ id: "p", name: "Researcher", followUp: "2026-11-22" }],
        correspondence: [{ id: "c", subject: "Funding", nextFollowUp: "2026-11-23" }],
        letters: [{ id: "l", title: "Inquiry", followUp: "2026-11-24" }],
    };
    const before = structuredClone(db);
    assert.deepEqual(agenda(db).map(x => x.id), ["todo", "p", "c", "l", "open", "e"]);
    assert.equal(agenda(db)[5].type, "Interview");
    assert.deepEqual(db, before);
});

test("agenda omits completed applications and handles missing collections and undated records", () => {
    const positions = ["Applied", "Interview", "Offer", "Rejected", "Withdrawn"].map(status => ({ id: status, status, deadline: "2026-12-01" }));
    assert.deepEqual(agenda({ positions, tasks: [{ title: "Undated" }], events: [{ date: "invalid" }] }), []);
});

test("calendar agenda includes historical deadlines without changing dashboard reminders", () => {
    const positions = ["Interested", "Preparing", "Applied", "Interview", "Offer", "Rejected", "Withdrawn"].map(status => ({ id: status, title: status, status, deadline: "2026-12-01" }));
    const db = { positions, tasks: [{ id: "done", title: "Done", due: "2026-12-01", done: true }], correspondence: [{ id: "email", subject: "Funding", nextFollowUp: "2026-12-01" }] };
    const before = structuredClone(db);
    assert.equal(agenda(db, { includeInactivePositions: true }).length, 8);
    assert.deepEqual(agenda(db).map(x => x.id).sort(), ["Interested", "Preparing", "email"]);
    assert.deepEqual(db, before);
});

test("follow-up changes and removals are reflected without stale or duplicate events", () => {
    const email = { id: "email", subject: "Funding", date: "2026-12-01", nextFollowUp: "2026-12-15" };
    const db = { correspondence: [email] };
    assert.deepEqual(agenda(db).map(x => [x.kind, x.id, x.when]), [["correspondence", "email", "2026-12-15"]]);
    email.nextFollowUp = "2027-01-02";
    assert.equal(agenda(db)[0].when, "2027-01-02");
    email.nextFollowUp = "";
    assert.deepEqual(agenda(db), []);
    assert.equal(db.events, undefined, "follow-ups must not create standalone event records");
});

test("workspace search finds different collections and linked university names with all query words", () => {
    const db = {
        universities: [{ id: "u1", name: "Example University", country: "Canada" }],
        professors: [{ id: "p1", name: "Ada Example", research: "Robotics", universityId: "u1" }],
        positions: [{ id: "r1", title: "Robotics PhD", universityId: "u1" }],
        letters: [{ id: "l1", title: "Inquiry", body: "<b>Robotics</b> research", professorId: "p1" }],
    };
    const kinds = Object.keys(db);
    assert.deepEqual(search(db, " EXAMPLE  robotics ", kinds).map(x => x.record.id), ["p1", "r1", "l1"]);
    assert.equal(search(db, "Canada", kinds).length, 1);
    assert.equal(search(db, "u1", kinds).length, 0);
    assert.equal(search(db, "<b>", kinds).length, 0);
    assert.deepEqual(search(db, "  ", kinds), []);
});

test("workspace search safely handles absent collections and searches literal user text", () => {
    assert.equal(search({ tasks: [{ title: "A <script>alert(1)</script> note" }] }, "alert(1)", ["tasks", "positions"]).length, 1);
    assert.deepEqual(search({}, "anything", ["tasks"]), []);
});
