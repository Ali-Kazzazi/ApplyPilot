const { test } = require("node:test");
const assert = require("node:assert/strict");
const S = require("./sheets");
const { merge, valid, emptyDatabase } = require("./merge");

test("sheet backups support old workspaces, idempotent imports and distinct same-name sheets", () => {
    valid({ tasks: [] });
    assert.deepEqual(emptyDatabase().sheets, []);
    const source = S.create("a", "Places");
    S.put(source, 1, 0, "تهران");
    const db = merge({ tasks: [] }, { sheets: [source] }).data;
    const second = S.create("b", "places");
    const next = merge(db, { sheets: [{ ...source, name: "Original" }, second] });
    assert.deepEqual(next.stats.sheets, { added: 1, matched: 1, renamed: 0 });
    assert.deepEqual(next.data.sheets.map(s => s.name), ["Places", "places (2)"]);
    assert.equal(next.data.sheets[0].cells["1,0"], "تهران");
    assert.equal(db.sheets.length, 1);
    assert.equal(second.name, "places");
    valid(JSON.parse(JSON.stringify(next.data)));
});

test("reject malformed spreadsheet backups before replacing records", () => {
    const sheet = S.create("a", "Example");
    for (const patch of [
        { rows: 0 }, { cols: 300 }, { rows: 9000 }, { id: "" }, { name: " " },
        { cells: { "30,0": "bad row" } }, { cells: { "0,0": 12 } }, { cells: { "0,0,1": "" } },
        { merges: [[1,1,1,1]] }, { merges: [[0,0,1,1],[1,1,1,2]] }, { merges: [[0,0,30,1]] },
    ]) assert.throws(() => valid({ sheets: [{ ...sheet, ...patch }] }));
    assert.throws(() => valid({ sheets: [sheet, sheet] }));
});

test("stack or juxtapose multiple ranges without copying unused margins or dropping hidden values", () => {
    const a = S.create("a","A"), b = S.create("b","B"), c = S.create("c","C");
    S.put(a,0,0,"Header");
    S.put(a,0,1,"Covered");
    a.merges.push([0,0,1,2]);
    S.put(b,1,1,"Second");
    b.merges.push([1,1,1,2]);
    S.put(c,0,0,"Last");
    const before = structuredClone([a,b,c]);
    const vertical = S.combine("m","Rows",[a,b,c],"rows");
    assert.deepEqual(vertical.cells, { "0,0":"Header", "0,1":"Covered", "3,1":"Second", "4,0":"Last" });
    assert.deepEqual(vertical.merges, [[0,0,1,2],[3,1,3,2]]);
    const horizontal = S.combine("n","Cols",[a,b,c],"cols");
    assert.deepEqual(horizontal.cells, { "0,0":"Header", "0,1":"Covered", "1,4":"Second", "0,6":"Last" });
    assert.deepEqual(horizontal.merges, [[0,0,1,2],[1,4,1,5]]);
    S.validate([vertical,horizontal]);
    assert.deepEqual([a,b,c], before);
    assert.throws(() => S.combine("d","D",[a],"rows"));
});

test("spreadsheet clipboard handles multiline cells, quotes, empty cells and expansion across Z", () => {
    const s = S.create("s","Sheet");
    const matrix = S.parseTSV('one\t"two\r\nlines"\t\r\n"say ""hi"""\t004\t<test>\r\n');
    assert.deepEqual(matrix, [["one","two\nlines",""],['say "hi"',"004","<test>"]]);
    const range = S.paste(s,29,25,matrix);
    assert.equal(S.address(range[2],range[3]), "AB31");
    assert.equal(s.rows, 31);
    assert.equal(s.cols, 28);
    assert.deepEqual(S.parseTSV(S.toTSV(s,range)), matrix);
    s.merges.push([29,25,30,25]);
    const snapshot = structuredClone(s);
    assert.throws(() => S.paste(s,29,24,matrix), /Unmerge/);
    assert.throws(() => S.paste(s,9999,25,matrix), /50,000/);
    assert.deepEqual(s, snapshot);
});
