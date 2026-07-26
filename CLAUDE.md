# DFW V1 Sales Demos

Next.js wrapper that ships the **Dayforce Flex Work V1 “Linear Demo”** — a guided, 11-beat
sales walkthrough of the Flex Work V1 product prototype — as a deployable static app
(zero-config Vercel deploy).

## Where everything came from

The demo is imported **verbatim** from the Claude Design project:

- Project: `Flex Work V1` — https://claude.ai/design/p/ed545ce4-0644-4864-aa02-ff75236129b3
- Focus file: `Linear Demo.html` (plus everything it loads at runtime)
- The design project's own CLAUDE.md is mirrored at
  [docs/claude-design-project/CLAUDE.md](docs/claude-design-project/CLAUDE.md) — read it for
  the prototype's internal conventions (V1 vocabulary, page-module pattern, changelog contract).

Sync tooling: the **DesignSync** MCP tool (claude.ai/design). Reads are `get_file` per path
(≤256 KiB per read); writes go through `finalize_plan` → `write_files`.
**DesignSync is main-session only — it is NOT available inside subagents**, so any re-sync
must run its get_file→Write loop in the main loop, one file per round.

## Repo layout

```
app/                         Next.js App Router shell
  hub/page.tsx               Landing hub at /hub (cards → the demos)
  layout.tsx, globals.css    Minimal Dayforce-blue chrome
next.config.ts               Root rewrites: "/" → the demo's index.html (beforeFiles),
                             and a catch-all "/:path*" → "/demos/linear/:path*"
                             (afterFiles) so the demo's RELATIVE asset paths resolve
                             from the bare origin. /linear + /demos/linear redirect to /.
docs/claude-design-project/  Verbatim copy of the design project's CLAUDE.md
public/demos/linear/         THE DEMO — served as static files, untouched by Next
```

### public/demos/linear/ (the imported prototype)

| Here | In the design project | Why |
|---|---|---|
| `index.html` | `Linear Demo.html` | renamed to be the directory index |
| `baseline.html` | `Index.html` | macOS/git case-insensitivity — `index.html` and `Index.html` can't coexist |
| everything else | same path | verbatim |

- **Runtime**: vanilla-JS SPA on `window.V1`. Load order matters:
  `core.js → data/ (industries → countries → generate → store → bookings) → everest-icons.js
  → chrome.js → pages/rate-engine.js → pages/*.js → pages/linear-extras.js → table-truncate.js
  → filters.js → linear-demo.js` (boots last; in `baseline.html` the boot file is `app.js` +
  `search.js` instead, and the same page modules).
- **Linear demo router**: `linear-steps.js` defines `V1.LINEAR_SCRIPT` (11 beats);
  `linear-demo.js` drives `V1.linear.go/next/back`. Session state persists in
  `sessionStorage` (`flexwork-linear-step`, `flexwork-linear-booking-v2`,
  `flexwork-linear-notes`); org/region switching persists to `localStorage` and reloads.
- **React islands** (only these use React 18.3.1 UMD + Babel standalone, loaded from unpkg
  with SRI pins): `linear-notes.jsx` (presenter dock, uses the Everest SidePanel),
  `ios-frame.jsx` (iPhone frame), `linear-mobile.jsx` / `pages/worker-mobile.jsx` /
  `pages/manager-mobile.jsx` (emulated phones). SheetJS is lazy-loaded from cdn.sheetjs.com
  by `pages/rate-engine.js` (Settings → Pricing upload).
- **Design systems**: the V1 look is `vendor/v1-tokens.css` (Dayforce Blue `#3067db`,
  Gilroy display / Helvetica body, FontAwesome 5 Free Solid 5.15.4). The Everest DS bundle
  lives in `_ds/everest-design-system-v2-…/` (`window.CeridianhcmComponents`) and is used
  only by the presenter dock + worker-panel tokens.
- All CSS is scoped under `.proto-app` (per-page `styles-*.css`).

## Fidelity notes (deviations from the design project)

1. **Unicode escapes materialized**: JS sources written locally have ``-style escapes
   emitted as literal characters. Runtime-identical (verified via node); don't "fix" them.
2. **Avatars are local stand-ins**: `vendor/avatars/*.jpg` (Dana Park, Marcus Lee,
   Marco Alvarez, Miya Lin) exceed the DesignSync 256 KiB read cap, so this repo carries
   generated initials-portrait JPEGs (AppKit-rendered). Replace with the real photos by
   downloading them from the design project UI if byte-exact art is ever needed.
3. **`Changelog.html` is a stub**: the real ~260 KB interactive changelog also exceeds the
   read cap; the stub links back to the design project. Only `baseline.html`'s footer links
   here — the linear demo strips that link at runtime (`linear-demo.js → demoFooter()`).
4. **Excluded on purpose** (not needed at runtime): `scraps/`, `screenshots/`, `uploads/`,
   `.thumbnail`, `_ds/flex-work-v1-design-system-…` (unreferenced by either entry point),
   `vendor/everest-icons/*.svg` (icons are inlined in `everest-icons.js`),
   `vendor/flag-usa.png` (unreferenced legacy; flags are inline SVGs from `data/countries.js`).
5. Some vendor fonts were copied from local mirrors rather than pulled through DesignSync:
   FontAwesome 5.15.4 (css + woff2), Gilroy woff2, and most Clarika weights. The three
   Clarika Light weights are byte-exact from the project.

## Dev / verify

```bash
npm install
npm run dev        # http://localhost:3000
```

- `/` — **the linear demo**. `/baseline.html` — free-roam app. `/hub` — landing hub.
  Watch the afterFiles catch-all when adding Next routes: real files and app routes win,
  but any new root-level path that collides with a demo file shadows it.
- The demo is 100% static under `public/`; there is no build step for it. `npm run build`
  only builds the Next shell.
- Sanity checks after any re-sync: `node --check` every `.js` (not `.jsx` — those are Babel
  JSX), and grep both entry points' `src=`/`href=` lists against disk.

## Deploy (Vercel)

Zero-config: import the repo in Vercel, framework preset **Next.js**, no env vars.
Everything under `public/` deploys as immutable static assets. The demo needs outbound
access to `unpkg.com` and `cdn.sheetjs.com` at runtime (CDN React/Babel/SheetJS).

## Re-syncing from the design project

1. `DesignSync list_files` on project `ed545ce4-0644-4864-aa02-ff75236129b3` for the diff.
2. `get_file` each changed path **in the main session** (not a subagent) and `Write` it into
   `public/demos/linear/` (respect the two renames above).
3. Large responses are persisted to `tool-results/*.txt` by the harness — extract with a
   `json.load(...)["content"]` script; never hand-transcribe base64.
4. Re-run the sanity checks, `npm run build`, and spot-check `/linear` in the browser.
