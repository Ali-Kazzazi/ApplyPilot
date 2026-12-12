"use strict";

(() => {
    const { emptyDatabase, valid, merge, newId } = ApplyPilotData;
    const database = new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error("Browser storage is unavailable."));
            return;
        }
        const request = indexedDB.open("applypilot", 1);
        request.onupgradeneeded = () => {
            request.result.createObjectStore("database");
            request.result.createObjectStore("attachments");
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
    let revision = 0;
    let pendingMerge;
    let writes = Promise.resolve();

    async function read(store, key) {
        const connection = await database;
        return new Promise((resolve, reject) => {
            const request = connection.transaction(store).objectStore(store).get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    const loadCurrent = async () =>
        (await read("database", "current")) ?? { revision: 0, data: emptyDatabase() };

    async function writeDatabase(data, expectedRevision) {
        const connection = await database;
        return new Promise((resolve, reject) => {
            const tx = connection.transaction("database", "readwrite");
            const store = tx.objectStore("database");
            const request = store.get("current");
            const nextRevision = expectedRevision + 1;
            let conflict;
            tx.oncomplete = () => resolve(nextRevision);
            tx.onabort = () => reject(conflict || tx.error || new Error("Save aborted."));
            request.onsuccess = () => {
                const previous = request.result;
                if ((previous?.revision ?? 0) !== expectedRevision) {
                    conflict = new Error("Records changed in another tab. Reload this page and try again.");
                    tx.abort();
                    return;
                }
                if (previous) store.put(previous, "backup");
                store.put({ revision: nextRevision, data }, "current");
            };
        });
    }

    function save(data, expectedRevision) {
        const snapshot = structuredClone(data);
        const result = writes.then(async () => {
            revision = await writeDatabase(snapshot, expectedRevision ?? revision);
            return true;
        });
        writes = result.catch(() => {});
        return result;
    }

    function chooseFile(accept = "") {
        return new Promise((resolve) => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = accept;
            input.hidden = true;
            const finish = (file) => {
                input.remove();
                resolve(file);
            };
            input.onchange = () => finish(input.files[0] || null);
            input.oncancel = () => finish(null);
            document.body.append(input);
            input.click();
        });
    }

    function download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        return true;
    }

    window.api = {
        platform: "web",
        getVersion: async () => document.querySelector('meta[name="applypilot-version"]').content,
        async load() {
            const current = await loadCurrent();
            revision = current.revision;
            return current.data;
        },
        save,
        async export(data) {
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            return download(blob, "applypilot-backup.json");
        },
        async import() {
            const file = await chooseFile(".json,application/json");
            if (!file) return null;
            const data = JSON.parse(await file.text());
            valid(data);
            const next = { ...emptyDatabase(), ...data };
            await save(next);
            return next;
        },
        async mergePreview() {
            pendingMerge = undefined;
            const file = await chooseFile(".json,application/json");
            if (!file) return null;
            const incoming = JSON.parse(await file.text());
            const current = await loadCurrent();
            const plan = merge(current.data, incoming);
            pendingMerge = { revision: current.revision, data: plan.data };
            return { fileName: file.name, stats: plan.stats, totals: plan.totals };
        },
        async mergeCommit() {
            if (!pendingMerge) throw new Error("No merge preview is pending.");
            const plan = pendingMerge;
            pendingMerge = undefined;
            await save(plan.data, plan.revision);
            return plan.data;
        },
        async mergeCancel() {
            pendingMerge = undefined;
            return true;
        },
        async attachFile() {
            const file = await chooseFile();
            if (!file) return null;
            const relativePath = "web:" + newId();
            const connection = await database;
            await new Promise((resolve, reject) => {
                const tx = connection.transaction("attachments", "readwrite");
                tx.oncomplete = resolve;
                tx.onabort = () => reject(tx.error || new Error("Attachment save aborted."));
                tx.objectStore("attachments").add(file, relativePath);
            });
            return { name: file.name, relativePath };
        },
        async openFile(path, name) {
            const file = await read("attachments", path);
            if (!file) throw new Error("Attachment is unavailable in this browser. Attach the original file again.");
            return download(file, name || file.name || "attachment");
        },
        async open(value) {
            const url = new URL(value);
            if (url.protocol === "mailto:") window.location.href = url.href;
            else if (["http:", "https:"].includes(url.protocol)) window.open(url.href, "_blank", "noopener,noreferrer");
        },
        async notify(title, body) {
            if (!("Notification" in window) || Notification.permission !== "granted") return false;
            try {
                new Notification(title, { body });
                return true;
            } catch {
                return false;
            }
        },
        async previewLetter(html) {
            const popup = window.open("", "_blank");
            if (!popup) throw new Error("Allow pop-ups for ApplyPilot to open the preview.");
            popup.opener = null;
            const doc = popup.document;
            doc.title = "Letter Preview";
            doc.documentElement.lang = "en";
            const style = doc.createElement("link");
            style.rel = "stylesheet";
            style.href = new URL("letter-preview.css", document.baseURI).href;
            doc.head.append(style);
            const preview = doc.createElement("main");
            preview.id = "letter";
            preview.setAttribute("aria-label", "Letter preview");
            preview.innerHTML = html;
            doc.body.append(preview);
        },
    };
})();
