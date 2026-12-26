"use strict";
window.ApplyPilotSheetView = (() => {
    const S = ApplyPilotSheets;
    let activeId, pending, saveState = "Saved", revision = 0;
    window.addEventListener("beforeunload", event => {
        if (saveState === "Saving…") {
            pending?.();
            event.preventDefault();
            event.returnValue = true;
        }
    });

    function mount(root, db, { esc, uid, toast, persist, icon, activateDialog, closeModal }) {
        const sheets = db.sheets;
        const find = selector => root.querySelector(selector);
        let sheet = sheets.find(s => s.id === activeId) || sheets[0];
        let anchor, end, range, grid, bar, editor;
        let selected = [], covered = new Map(), nodes = new Map();
        function status(value) {
            saveState = value;
            const button = document.querySelector("#sheetSave");
            if (!button) return;
            button.textContent = value;
            button.classList.toggle("danger", value === "Retry save");
            button.disabled = value !== "Retry save";
        }
        // The web adapter serializes writes. Only the latest result updates the indicator.
        function save(delay = 0) {
            const token = ++revision;
            status("Saving…");
            clearTimeout(save.timer);
            pending = async () => {
                clearTimeout(save.timer);
                pending = null;
                const ok = await persist();
                if (token === revision) status(ok ? "Saved" : "Retry save");
            };
            if (delay) save.timer = setTimeout(pending, delay);
            else pending();
        }

        function dialog(action) {
            const adding = action === "new", combining = action === "combine", deleting = action === "delete";
            const [title, submit] = {
                new: ["New sheet", "Create sheet"], combine: ["Merge sheets", "Merge sheets"],
                rename: ["Rename sheet", "Rename"], delete: ["Delete sheet?", "Delete sheet"],
            }[action];
            let name = sheet?.name;
            if (adding) {
                let i = 1;
                do { name = "Sheet " + i++; } while (S.uniqueName(sheets, name) !== name);
            }
            if (combining) name = S.uniqueName(sheets, "Merged sheet");
            const opener = document.activeElement;
            document.querySelector("#modalRoot").innerHTML = `
                <dialog class="modal sheet-dialog" id="editDialog" aria-labelledby="sheetTitle">
                  <form>
                    <div class="modalheader"><h2 id="sheetTitle">${title}</h2>
                      <button class="close" type="button" aria-label="Close">×</button></div>
                    <div class="modalbody">
                      ${deleting ? `Delete <strong dir="auto">${esc(name)}</strong> and all its cells? This cannot be undone.` :
                      `<label>Sheet name<input id="sheetName" dir="auto" required maxlength="80" autocomplete="off" value="${esc(name)}"></label>`}
                      ${combining ? `<label>Layout<select id="sheetLayout">
                          <option value="rows">Stack rows from top to bottom</option>
                          <option value="cols">Place columns side by side</option>
                        </select></label>
                        <fieldset><legend>Sheets in tab order</legend>
                        ${sheets.map((s,i) => `<label><input type="checkbox" value="${i}" ${s === sheet || sheets.length === 2 ? "checked" : ""}> <bdi>${esc(s.name)}</bdi></label>`).join("")}
                        </fieldset>
                        <span class="muted small">All used cells are copied, including headers. Original sheets stay unchanged.</span>` : ""}
                      <div class="sheet-error" role="alert"></div>
                    </div>
                    <div class="modalfooter"><button type="button" class="btn">Cancel</button>
                      <button type="submit" class="btn ${deleting ? "danger" : "primary"}">${submit}</button></div>
                  </form>
                </dialog>`;
            const modal = document.querySelector("#editDialog");
            activateDialog(modal, opener);
            modal.querySelectorAll('button[type="button"]').forEach(b => b.onclick = closeModal);
            const input = modal.querySelector("#sheetName");
            input?.select();
            if (deleting) modal.querySelector(".modalfooter button").focus();
            modal.querySelector("form").onsubmit = event => {
                event.preventDefault();
                try {
                    const value = input?.value.trim();
                    if (deleting) {
                        const index = sheets.indexOf(sheet);
                        sheets.splice(index, 1);
                        sheet = sheets[index] || sheets.at(-1);
                    } else {
                        if (!value) throw Error("Enter a sheet name.");
                        const others = sheets.filter(s => adding || combining || s !== sheet);
                        if (S.uniqueName(others, value) !== value) throw Error("That name is already in use.");
                        if (adding || combining) {
                            const sources = [...modal.querySelectorAll("input:checked")].map(el => sheets[el.value]);
                            sheet = adding ? S.create(uid(), value)
                                : S.combine(uid(), value, sources, modal.querySelector("select").value);
                            sheets.push(sheet);
                        } else sheet.name = value;
                    }
                } catch (error) {
                    modal.querySelector(".sheet-error").textContent = error.message;
                    return;
                }
                closeModal();
                save();
                draw();
                nodes.get("0,0")?.focus({ preventScroll: true });
            };
        }

        function draw() {
            activeId = sheet?.id;
            nodes.clear();
            if (!sheet) {
                root.innerHTML = `<div class="card sheet-empty">${icon("sheets")}<h2>Create your first sheet</h2>
                    <p class="muted">Start with a blank grid or paste a table from Excel.</p>
                    <button class="btn primary" id="sheetNew">+ New sheet</button></div>`;
                find("#sheetNew").onclick = () => dialog("new");
                return;
            }
            root.innerHTML = `<div class="sheet-book">
                <div class="sheet-tools">
                  <button class="btn sm primary" id="sheetNew">+ New sheet</button>
                  <button class="btn sm" id="sheetCombine" ${sheets.length < 2 ? "disabled" : ""}>Merge sheets</button>
                  <button class="btn sm" id="sheetRename">Rename</button>
                  <button class="btn sm danger" id="sheetDelete">Delete sheet</button>
                  <button class="btn sm" id="sheetSave"></button>
                </div>
                <div class="sheet-tools sheet-edit">
                  <output id="sheetAddress" aria-label="Selection"></output>
                  <textarea rows="1" id="sheetValue" dir="auto" aria-label="Cell value" placeholder="Enter a value"></textarea>
                  <button class="btn sm" id="cellMerge">Merge cells</button>
                  <button class="btn sm" id="cellSplit">Unmerge</button>
                </div>
                <div class="sheet-scroll"><table aria-label="${esc(sheet.name)}" role="grid"></table></div>
                <div class="sheet-bottom">
                  <div class="sheet-tabs" role="group" aria-label="Sheet tabs">
                  ${sheets.map((s,i) => `<button data-sheet="${i}" dir="auto" title="${esc(s.name)}" aria-pressed="${s === sheet}">${esc(s.name)}</button>`).join("")}
                  </div>
                  <div class="sheet-size"><button id="sheetRows" class="link">+ Rows</button>
                    <button id="sheetCols" class="link">+ Column</button></div>
                </div>
              </div>
              <p class="sheet-hint muted small">Double-click to edit. Drag or Shift-click to select a range. Merging shows the top-left value. Unmerge to reveal the other values.</p>`;
            status(saveState);
            find("#sheetSave").onclick = () => save();
            find("#sheetNew").onclick = () => dialog("new");
            find("#sheetRename").onclick = () => dialog("rename");
            find("#sheetDelete").onclick = () => dialog("delete");
            find("#sheetCombine").onclick = () => dialog("combine");
            find("#sheetRows").onclick = () => grow(10, 0);
            find("#sheetCols").onclick = () => grow(0, 1);
            find("#cellMerge").onclick = () => {
                sheet.merges.push(range);
                save();
                paint(range[0], range[1]);
            };
            find("#cellSplit").onclick = () => {
                sheet.merges = sheet.merges.filter(m => !S.intersects(range, m));
                save();
                paint(range[0], range[1]);
            };
            const tabs = find(".sheet-tabs");
            const active = tabs.querySelector('[aria-pressed="true"]');
            tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
            tabs.onclick = event => {
                if (!event.target.hasAttribute("data-sheet")) return;
                sheet = sheets[event.target.dataset.sheet];
                draw();
                nodes.get("0,0").focus({ preventScroll: true });
            };
            bar = find("#sheetValue");
            grid = find("table");
            bindGrid();
            paint(0, 0, false);
        }

        function grow(rows, cols) {
            try { S.checkSize(sheet.rows + rows, sheet.cols + cols); }
            catch (error) { return toast(error.message); }
            const r = rows ? sheet.rows : anchor[0], c = cols ? sheet.cols : anchor[1];
            sheet.rows += rows;
            sheet.cols += cols;
            save();
            paint(r, c);
        }

        function paint(r, c, focus = true) {
            nodes.clear();
            covered.clear();
            selected = [];
            for (const rect of sheet.merges)
                S.eachCell(rect, (y,x) => covered.set(y + "," + x, rect));
            const columns = Array.from({ length: sheet.cols }, (_, i) => `<th scope="col">${S.column(i)}</th>`);
            let html = `<thead><tr><th></th>${columns.join("")}</tr></thead><tbody>`;
            for (let y = 0; y < sheet.rows; y++) {
                html += `<tr><th scope="row">${y+1}</th>`;
                for (let x = 0; x < sheet.cols; x++) {
                    const key = y + "," + x, rect = covered.get(key);
                    if (rect && (y !== rect[0] || x !== rect[1])) continue;
                    const span = rect ? `rowspan="${rect[2]-y+1}" colspan="${rect[3]-x+1}"` : "";
                    html += `<td tabindex="-1" data-cell="${key}" ${span} dir="auto">${esc(sheet.cells[key])}</td>`;
                }
                html += "</tr>";
            }
            grid.innerHTML = html + "</tbody>";
            for (const td of grid.querySelectorAll("td")) nodes.set(td.dataset.cell, td);
            select(r, c, false, focus);
        }
        const rectAt = (r,c) => covered.get(r + "," + c) || [r,c,r,c];
        function select(r, c, extend = false, focus = true) {
            end = rectAt(r, c);
            if (!extend) anchor = end;
            range = [Math.min(anchor[0],end[0]), Math.min(anchor[1],end[1]),
                Math.max(anchor[2],end[2]), Math.max(anchor[3],end[3])];
            for (const td of selected) {
                td.removeAttribute("aria-selected");
                td.tabIndex = -1;
            }
            selected = [];
            S.eachCell(range, (y,x) => {
                const td = nodes.get(y + "," + x);
                if (td) {
                    td.setAttribute("aria-selected", "true");
                    selected.push(td);
                }
            });
            const cell = nodes.get(anchor[0] + "," + anchor[1]);
            cell.tabIndex = 0;
            const first = S.address(range[0],range[1]), last = S.address(range[2],range[3]);
            find("#sheetAddress").textContent = first === last ? first : first + ":" + last;
            const merged = sheet.merges.some(m => S.intersects(m, range));
            find("#cellMerge").disabled = merged || first === last;
            find("#cellSplit").disabled = !merged;
            bar.value = sheet.cells[cell.dataset.cell] || "";
            if (focus) {
                cell.focus({ preventScroll: true });
                nodes.get(end[0] + "," + end[1]).scrollIntoView({ block: "nearest", inline: "nearest" });
            }
        }

        function move(key, shift) {
            const extend = shift && key.startsWith("Arrow");
            const [r,c,b,d] = extend ? end : anchor;
            const target = {
                ArrowRight: [r,d+1], ArrowLeft: [r,c-1], ArrowDown: [b+1,c], ArrowUp: [r-1,c],
                Tab: shift ? [r,c-1] : [r,d+1], Enter: shift ? [r-1,c] : [b+1,c],
            }[key];
            if (!target || target[0] < 0 || target[1] < 0 || target[0] >= sheet.rows || target[1] >= sheet.cols)
                return false;
            select(...target, extend);
            return true;
        }

        function edit(input, td) {
            const [r,c] = anchor, original = sheet.cells[[r,c]] || "";
            editor = input;
            input.oninput = () => {
                S.put(sheet, r, c, input.value);
                if (input === bar) td.textContent = input.value;
                else bar.value = input.value;
                save(350);
            };
            input.onblur = () => {
                editor = null;
                if (input !== bar) td.textContent = sheet.cells[[r,c]] || "";
                pending?.();
            };
            input.onkeydown = event => {
                if (event.isComposing || (event.key === "Enter" && event.altKey)) return;
                if (!["Enter","Escape","Tab"].includes(event.key)) return;
                event.preventDefault();
                event.stopPropagation();
                if (event.key === "Escape") {
                    input.value = original;
                    input.oninput();
                }
                input.blur();
                if (!move(event.key, event.shiftKey)) td.focus();
            };
        }

        function inline(td, initial) {
            const input = document.createElement("textarea");
            input.setAttribute("aria-label", "Edit " + S.address(...anchor));
            input.dir = "auto";
            input.value = initial ?? td.textContent;
            td.replaceChildren(input);
            edit(input, td);
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
            if (initial !== undefined) input.oninput();
        }

        function bindGrid() {
            bar.onfocus = () => edit(bar, nodes.get(anchor[0] + "," + anchor[1]));
            grid.onmousedown = e => {
                if (e.button !== 0 || !e.target.dataset.cell) return;
                e.preventDefault();
                editor?.blur();
                const [r,c] = e.target.dataset.cell.split(",").map(Number);
                select(r, c, e.shiftKey);
            };
            grid.onmouseover = e => {
                if (e.buttons !== 1 || editor || !e.target.dataset.cell) return;
                const [r,c] = e.target.dataset.cell.split(",").map(Number);
                select(r, c, true);
            };
            grid.onclick = e => {
                if (e.detail !== 0 || !e.target.dataset.cell) return;
                editor?.blur();
                select(...e.target.dataset.cell.split(",").map(Number), e.shiftKey);
            };
            grid.ondblclick = e => {
                if (e.target.dataset.cell && !editor) inline(e.target);
            };
            grid.onkeydown = e => {
                if (editor || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
                if (e.key === "Delete" || e.key === "Backspace") {
                    for (const td of selected) {
                        delete sheet.cells[td.dataset.cell];
                        td.textContent = "";
                    }
                    bar.value = "";
                    save();
                } else if (e.key === "F2") inline(e.target);
                else if (e.key.length === 1) inline(e.target, e.key);
                else if (!move(e.key, e.shiftKey)) return;
                e.preventDefault();
            };
            grid.oncopy = e => {
                if (editor) return;
                e.preventDefault();
                e.clipboardData.setData("text/plain", S.toTSV(sheet, range));
            };
            grid.onpaste = e => {
                if (editor || !e.clipboardData.types.includes("text/plain")) return;
                e.preventDefault();
                try {
                    const values = S.parseTSV(e.clipboardData.getData("text/plain"));
                    const rect = S.paste(sheet, anchor[0], anchor[1], values);
                    save();
                    paint(rect[0], rect[1]);
                    select(rect[2], rect[3], true);
                } catch (error) { toast(error.message); }
            };
        }
        draw();
    }
    return { mount };
})();
