# ApplyPilot 2.3.0 — University application workspace

An offline-first desktop and web application for managing Master's and PhD admissions.

## Getting started

Requires Node.js 22.12.0 or later and npm. To run the current source, open a terminal in the project folder and run these commands.

```sh
npm install
npm start
```

The workspace footer and **Settings & backup → Privacy & storage** display **ApplyPilot 2.3.0**. Both the desktop and web builds use the version in `package.json`.

## Build and run

### Electron on Windows

`npm run build` creates the Windows installer and portable executable in `dist/`. Use `npm run build:installer` or `npm run build:portable` for a single target.

### Web

```sh
npm run build:web
npm run start:web
```

Open [http://localhost:8080](http://localhost:8080). The web build uses Node.js standard libraries and requires no npm dependency installation. You can also deploy the contents of `dist/web/` to a static web host. The included server defaults to the loopback interface and accepts `HOST` and `PORT` environment variables.

### Docker

```sh
docker build -t applypilot .
docker run --rm -p 127.0.0.1:8080:8080 applypilot
```

Open [http://localhost:8080](http://localhost:8080). The container serves the web application. Data stays in the browser, so restarting the container at the same address preserves your workspace. Published port 8080 is bound to the Docker host's loopback interface.

## Included features

- Refreshed teal workspace with grouped navigation, consistent SVG icons, offline system fonts and an accessible mobile navigation drawer
- Action-focused overview with upcoming/past-due reminders, position stages, recently added positions and next tasks; submitted/closed application deadlines stay out of the action queue
- Workspace-wide search across the eight record collections and linked names; use **Ctrl/Cmd+K** to focus search, then Enter or the search button
- Keyboard-accessible native dialogs for Quick add and record editing, with focus restoration and visible focus indicators

- Dashboard, university profiles, professor profiles with publications/research fit, positions and admissions pipeline
- Read-only details for records in tables, the dashboard, calendar, pipeline, activity history, comparison and checklists. Click a record value or a linked university, professor or position to open its details. Editing is available from the details panel.
- Rich-text letters with first-contact/follow-up/thank-you/interview templates, placeholders and merged preview
- Open a populated `mailto:` draft in your default email app (does not send or confirm delivery)
- Email correspondence log with follow-up dates
- Activity history timeline for professors, letters and emails, with professor, record type, date range and text filters. Open it from the sidebar or a professor's History button. Dates come from existing records; undated records appear last and are excluded by date filters. This is a view of current records, not a log of edits.
- Monthly calendar with events, deadlines, tasks and follow-ups from professors, letters and email logs; event dates are required
- Task list and in-app desktop notifications for items **due today while the app is running**
- Position-specific application document checklists and completion tracking
- Local file attachments copied to the Electron user-data directory; open files from the Documents page
- Side-by-side university comparison and basic application analytics
- Search, JSON data import/export, atomic writes and `.bak` database backup

## Sheets

Open **Workspace → Sheets → New sheet**. Type to replace a value or double-click to edit. Use the arrow keys, Tab and Enter to move. Drag or Shift-click to select a range. Copy and paste tables as tab-separated text, including from Excel. Values are plain text. Formulas are not evaluated. Each grid supports up to 50,000 cells, 10,000 rows and 256 columns.

- **Merge cells** displays the top-left value. The other values stay in the database and reappear after **Unmerge**.
- **Merge sheets** copies the selected sheets in tab order into a new sheet. Stack rows or place columns side by side. Headers, internal gaps and merged ranges are retained. Empty trailing space is omitted between sheets.
- Changes save automatically. Wait for **Saved** before closing. JSON backups include sheets. Merging backups skips existing IDs and adds a suffix to conflicting names. Older backups can omit the sheets collection.

## Storage and backups

Electron stores records in its userData directory (`applypilot.json`) and attachments in the adjacent `attachments/` folder. The web app stores both in IndexedDB. The browser profile, hostname and port determine which workspace you see. Clearing site data removes that workspace, and devices and browsers each have their own copy.

To transfer records between Electron and web, export a JSON backup from **Settings & backup**, then import or merge it in the other version. JSON backups contain records and attachment metadata. Keep a separate copy of your attachment files and attach them again after moving to a different browser or platform.

## Interface development

Open **Settings & backup → Theme** to choose Classic (default), Solarized Light, Gruvbox, Nord, Dracula or Cyberpunk. Changes apply immediately. Each browser or desktop profile stores its own choice locally, separate from JSON backups.

The [interface design system](design-system/applypilot/MASTER.md) records the UI UX Pro Max guidance applied to this Electron/vanilla JavaScript app. Semantic theme tokens live in `style.css`. The interface uses local fonts. `workspace.js` derives reminders and search results without changing records.

Run `npm test` for the activity-history, sheet and workspace projection tests. Run `npm run test:ui` for calendar creation/editing, follow-ups, cross-page checks and persistence after reload in a hidden Electron window with isolated test data (requires the installed Electron binary). This also rebuilds the web app. Use `npm run build:web` after interface changes; the static preview server must be restarted to serve the new build. Rebuild the Windows installer or portable package to update an existing executable.

## Limitations

- No direct Gmail or Google Calendar sync, background scheduler, automatic email sending, or web scraping.
- Notifications are due-today checks while the app is open; they are not scheduled at exact times and do not run when closed.
- Application costs have no currency conversion; keep values in one currency if comparing totals.
- Rich-text formatting uses the browser's legacy `execCommand`.
- Windows builds are unsigned.


## Letter preview (v2)

The **Preview merged letter** button now opens a dedicated Electron BrowserWindow.
Its native menu is removed and the preview HTML contains no editor toolbar or application navigation.
The editing toolbar remains available in the letter editor. Close the preview using the window's native close button.
The web version opens the preview in a separate browser tab or window.

## Merge JSON databases

To prepare a research file with a web-enabled AI, use the [research prompt](database-research-prompt.md), [blank template](database-template.json), and [JSON Schema](database.schema.json).

Go to **Settings & backup → Merge JSON files**, choose another ApplyPilot JSON backup, review the category-by-category preview and confirm. The merge adds new records, skips existing records with the same IDs, matches universities by name and country and professors by name and university, and remaps IDs on conflicts. Existing records and settings are preserved. Electron saves the previous database to `applypilot.json.bak` when one exists. The web version keeps the previous revision in IndexedDB.

Note: Attached documents are not included in JSON backups; merge operates on JSON metadata only. Links to local attachments from another computer may not work. Keep a backup and verify linked records after merging. The operation is intended for trusted ApplyPilot JSON files.
