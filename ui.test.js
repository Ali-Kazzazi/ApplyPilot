const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const path = require("node:path");
const fs = require("node:fs/promises");
const os = require("node:os");
const run = promisify(execFile);

test("calendar and workspace flows in Chromium with isolated browser storage", { timeout: 120000 }, async () => {
    await run(process.execPath, ["web.js", "build"], { cwd: __dirname });
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), "applypilot-ui-"));
    env.APPLYPILOT_TEST_PROFILE = profile;
    try {
        const { stdout, stderr } = await run(require("electron"), [path.join(__dirname, "tests", "ui.js")], {
            cwd: __dirname, env, timeout: 100000, windowsHide: true,
        });
        assert.match(stdout, /UI checks passed/);
        console.log(stdout.trim());
        if (stderr) console.log(stderr.trim());
    } finally {
        assert.equal(path.dirname(path.resolve(profile)), path.resolve(os.tmpdir()));
        await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
});
