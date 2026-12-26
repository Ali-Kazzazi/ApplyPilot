"use strict";

const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const output = path.join(__dirname, "dist", "web");
const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
};
const files = ["index.html", "style.css", "themes.js", "history.js", "sheets.js", "sheet-view.js", "merge.js", "workspace.js", "web-api.js", "renderer.js", "letter-preview.css"];

async function build() {
    const { version } = require("./package.json");
    const html = (await fs.readFile(path.join(__dirname, "index.html"), "utf8"))
        .replace("</head>", `    <meta name="applypilot-version" content="${version}" />\n</head>`)
        .replace('<script src="renderer.js">', '<script src="web-api.js"></script>\n    <script src="renderer.js">');
    await fs.mkdir(output, { recursive: true });
    await Promise.all(files.filter((file) => file !== "index.html").map((file) =>
        fs.copyFile(path.join(__dirname, file), path.join(output, file))
    ));
    await fs.writeFile(path.join(output, "index.html"), html);
    console.log(`Web build created in ${output}`);
}

async function serve() {
    const assets = new Map(await Promise.all(files.map(async (name) =>
        ["/" + name, {
            body: await fs.readFile(path.join(output, name)),
            type: types[path.extname(name)],
        }]
    )));
    assets.set("/", assets.get("/index.html"));
    const port = Number(process.env.PORT || 8080);
    const host = process.env.HOST || "127.0.0.1";
    const server = http.createServer((request, response) => {
        if (!["GET", "HEAD"].includes(request.method)) {
            response.writeHead(405, { Allow: "GET, HEAD" }).end();
            return;
        }
        const asset = assets.get(request.url.split("?", 1)[0]);
        if (!asset) {
            response.writeHead(404).end();
            return;
        }
        response.writeHead(200, {
            "Content-Type": asset.type,
            "Content-Length": asset.body.length,
            "Cache-Control": "no-cache",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        });
        response.end(request.method === "HEAD" ? undefined : asset.body);
    });
    server.listen(port, host, () => console.log(`ApplyPilot listening at http://${host}:${server.address().port}`));
}

async function main() {
    if (process.argv[2] === "build") await build();
    else if (process.argv[2] === "serve") await serve();
    else throw new Error("Usage: node web.js build|serve");
}

main().catch((error) => {
    console.error(error.code === "ENOENT" && process.argv[2] === "serve"
        ? "Web build missing. Run npm run build:web first."
        : error.message);
    process.exitCode = 1;
});
