# ApplyPilot interface system

## Direction

Calm, practical academic application workspace. Use a flat interface, forest teal actions, neutral surfaces, outlined SVG icons and a consistent spacing scale. The dashboard prioritizes the next dated action, followed by workspace counts, reminders, application stages and tasks. All numbers are calculated from local records.

This revision used [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) and its design-system and modal-focus searches. Flat Design, productivity color guidance, contrast, resilient text and keyboard interaction guidance fit this app. The generator's marketing-page patterns did not fit the installed Electron/vanilla JavaScript application, including after a narrower dashboard query; the workspace structure is a deliberate product-specific adaptation. No landing-page pattern is claimed as a verified dashboard match.

## Implementation

- `style.css` defines shared semantic tokens in `:root` and palette overrides in `[data-theme]`. Reuse these tokens for new screens. `themes.js` restores the local theme before the workspace loads. The Settings previews use the same palettes.
- System fonts keep the entire interface usable offline with no font downloads. Body text uses Segoe UI with platform sans-serif fallbacks.
- Classic uses primary text `#203b37`, secondary text `#60736e`, action `#087568`, background `#f6f8f7`, surface `#ffffff` and hero `#0c514b`. Use `--banner-ink` for strong text on the hero across themes. Status badges use text as well as color.
- Cards use a 16px radius; controls use 7–8px. Typical spacing is 8, 12, 16, 20, 24 and 32px. Keep shadows for overlays.
- `renderer.js` owns one outlined SVG icon helper. Decorative icons are hidden from assistive technology. Do not use emoji for navigation or system controls.
- Preserve existing collections and persistence APIs. `workspace.js` contains pure agenda, local-date and cross-collection search projections.

## Interaction rules

- Desktop navigation is grouped into workspace, applications, and preparation/insights. The selected section exposes `aria-current`.
- At 760px and below, use a labelled drawer with background inertness, keyboard focus containment, an explicit close control and Escape handling.
- Native `dialog` elements provide editor and quick-add focus containment. Return focus to the opener, or Quick add when the previous opener has been replaced.
- Workspace search has a visible submit control and Ctrl/Cmd+K shortcut. Search covers the eight record collections, including linked university, professor and position names. Section filtering stays within its section.
- Upcoming reminders include events, incomplete tasks, open application deadlines and professor/letter/email follow-ups. Past-due reminders omit historical calendar events. Submitted and closed application deadlines are omitted from the dashboard action queue; the calendar retains them.
- Empty states explain the next useful action. Never seed demo data into a user's database.
- Avoid clipping essential text. Allow badges and user-entered names to wrap. Tables may scroll within their own container.
- Respect `prefers-reduced-motion`. Provide visible keyboard focus and explicit form labels.

## Validation

Run `npm test`, `node --check renderer.js`, and `npm run build:web`. Verify empty and populated dashboards, cross-collection search, editor save/cancel, related-record navigation, reminder switching, all navigation destinations, and 375/768/1024/1440px layouts. Build Windows packages from the updated source to include `workspace.js`.
