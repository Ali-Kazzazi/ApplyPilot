// Coordinates are zero-based. Rectangles include both endpoints.
// Store only populated cells, even when a merge temporarily covers them.
(function (root) {
    "use strict";
    const maxCells = 50000;
    function checkSize(rows, cols) {
        if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
            rows < 1 || cols < 1 || rows > 10000 || cols > 256 || rows * cols > maxCells)
            throw Error("A sheet can have up to 10,000 rows, 256 columns and 50,000 cells in total.");
    }
    function create(id, name, rows = 30, cols = 12) {
        checkSize(rows, cols);
        return { id, name, rows, cols, cells: {}, merges: [] };
    }
    const normalized = name => name.trim().normalize("NFKC").toLowerCase();
    function uniqueName(sheets, base) {
        const used = new Set(sheets.map(s => normalized(s.name)));
        let name = base.trim();
        for (let i = 2; used.has(normalized(name)); i++) {
            const suffix = " (" + i + ")";
            name = base.slice(0, 80 - suffix.length).trim() + suffix;
        }
        return name;
    }
    function column(c) {
        let label = "";
        for (let n = c + 1; n; n = Math.floor((n - 1) / 26))
            label = String.fromCharCode(65 + (n - 1) % 26) + label;
        return label;
    }
    const address = (r, c) => column(c) + (r + 1);
    const intersects = ([r,c,b,d], [y,x,v,u]) => r <= v && b >= y && c <= u && d >= x;
    function eachCell([r,c,b,d], visit) {
        for (let y = r; y <= b; y++)
            for (let x = c; x <= d; x++) visit(y, x);
    }
    function validate(sheets) {
        const ids = new Set(), names = new Set();
        for (const s of sheets) {
            if (typeof s.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(s.id) || ids.has(s.id))
                throw Error("Missing, invalid or duplicate sheet ID.");
            ids.add(s.id);
            if (typeof s.name !== "string" || !s.name.trim() || s.name.length > 80 || names.has(normalized(s.name)))
                throw Error("Invalid or duplicate sheet name.");
            names.add(normalized(s.name));
            checkSize(s.rows, s.cols);
            if (!s.cells || typeof s.cells !== "object" || Array.isArray(s.cells) || !Array.isArray(s.merges))
                throw Error("Invalid sheet data.");
            for (const [key, value] of Object.entries(s.cells)) {
                const [r, c] = key.split(",").map(Number);
                if (!/^(0|[1-9]\d*),(0|[1-9]\d*)$/.test(key) || r >= s.rows || c >= s.cols || typeof value !== "string")
                    throw Error("Invalid sheet cell.");
            }
            const occupied = new Set();
            for (const rect of s.merges) {
                if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isInteger))
                    throw Error("Invalid merged cells.");
                const [r,c,b,d] = rect;
                if (r < 0 || c < 0 || b >= s.rows || d >= s.cols || r > b || c > d || (r === b && c === d))
                    throw Error("Invalid merged range.");
                eachCell(rect, (y,x) => {
                    const key = y * s.cols + x;
                    if (occupied.has(key)) throw Error("Overlapping merged cells.");
                    occupied.add(key);
                });
            }
        }
    }

    // Keep interior gaps but omit unused trailing rows or columns between sheets.
    function combine(id, name, sources, direction) {
        if (sources.length < 2) throw Error("Select at least two sheets.");
        const vertical = direction === "rows";
        let rows = 0, cols = 0;
        const cells = {}, merges = [];
        for (const sheet of sources) {
            const dy = vertical ? rows : 0, dx = vertical ? 0 : cols;
            for (const [key, value] of Object.entries(sheet.cells)) {
                const [r, c] = key.split(",").map(Number);
                cells[[dy+r, dx+c]] = value;
                rows = Math.max(rows, dy+r+1);
                cols = Math.max(cols, dx+c+1);
            }
            for (const [r,c,b,d] of sheet.merges) {
                merges.push([dy+r, dx+c, dy+b, dx+d]);
                rows = Math.max(rows, dy+b+1);
                cols = Math.max(cols, dx+d+1);
            }
        }
        rows = Math.max(1, rows);
        cols = Math.max(1, cols);
        if (Math.max(30, rows) * Math.max(12, cols) <= maxCells) {
            rows = Math.max(30, rows);
            cols = Math.max(12, cols);
        }
        return { ...create(id, name, rows, cols), cells, merges };
    }
    function put(sheet, r, c, value) {
        if (value === "") delete sheet.cells[[r,c]];
        else sheet.cells[[r,c]] = value;
    }
    function paste(sheet, r, c, matrix) {
        const width = matrix.reduce((n, row) => Math.max(n, row.length), 0);
        const rect = [r, c, r + matrix.length - 1, c + width - 1];
        const rows = Math.max(sheet.rows, rect[2] + 1), cols = Math.max(sheet.cols, rect[3] + 1);
        checkSize(rows, cols);
        if ((width > 1 || matrix.length > 1) && sheet.merges.some(m => intersects(rect, m)))
            throw Error("Unmerge the destination cells before pasting a table.");
        sheet.rows = rows;
        sheet.cols = cols;
        matrix.forEach((row, i) => row.forEach((v, j) => put(sheet, r+i, c+j, v)));
        return rect;
    }

    // Excel uses tab-separated text and quotes cells containing line breaks.
    function parseTSV(text) {
        text = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
        const matrix = [[]];
        let value = "", quoted = false, count = 1;
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (quoted) {
                if (ch !== '"') value += ch;
                else if (text[i+1] === '"') { value += '"'; i++; }
                else quoted = false;
            } else if (ch === '"' && !value && /^"(?:[^"]|"")*"(?=\t|\n|$)/.test(text.slice(i))) {
                quoted = true;
            } else if (ch === "\t" || ch === "\n") {
                if (++count > maxCells) throw Error("Too many cells to paste.");
                matrix.at(-1).push(value);
                if (ch === "\n") matrix.push([]);
                value = "";
            } else value += ch;
        }
        matrix.at(-1).push(value);
        return matrix;
    }
    function toTSV(sheet, rect) {
        const rows = [];
        eachCell(rect, (y, x) => {
            if (x === rect[1]) rows.push([]);
            const v = sheet.cells[[y,x]] || "";
            rows.at(-1).push(/[\t\n\r"]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v);
        });
        return rows.map(row => row.join("\t")).join("\n");
    }
    const api = { create, uniqueName, column, address, intersects, eachCell, validate, checkSize, combine, put, paste, parseTSV, toTSV };
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    else root.ApplyPilotSheets = api;
})(globalThis);
