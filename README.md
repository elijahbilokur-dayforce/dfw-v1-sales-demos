# DFW V1 Sales Demos

Deployable home for the **Dayforce Flex Work V1 — Linear Demo**: a guided, 11-beat sales
walkthrough of the Flex Work V1 product prototype, wrapped in a minimal Next.js app so it
deploys to Vercel with zero configuration.

## Quickstart

```bash
npm install
npm run dev
```

Then open:

| Route | What it is |
|---|---|
| `/` | **The Linear Demo** — guided walkthrough with presenter dock |
| `/baseline.html` | The full Flex Work V1 app, free-roam (no script) |
| `/hub` | Landing hub (links to both) |

(`/linear` and `/demos/linear` still work — they redirect to `/`.)

## Deploy to Vercel

1. Push this repo to GitHub (or your git host).
2. In Vercel: **Add New → Project → import the repo**.
3. Framework preset auto-detects **Next.js**. No environment variables, no build settings.
4. Deploy. The demo lives at `https://<your-app>.vercel.app/` — the bare URL is the demo.

The demo itself is pure static files under `public/demos/linear/` — Next.js only provides
the root rewrites that serve it from `/`. Runtime CDN dependencies: `unpkg.com`
(React 18 UMD + Babel standalone, SRI-pinned) and `cdn.sheetjs.com` (lazy, only for the
Settings → Pricing spreadsheet upload).

## Presenting the demo

- The demo opens on beat 1 with a floating presenter dock (talk track + Next/Back).
- Beat position and booking state persist per tab via `sessionStorage` — reload safe.
- Org switcher (top-right account menu) re-seeds the whole dataset per industry; region
  switcher re-localizes currencies/addresses. Both persist via `localStorage`.

## Source of truth

Imported verbatim from the Claude Design project
[Flex Work V1](https://claude.ai/design/p/ed545ce4-0644-4864-aa02-ff75236129b3?file=Linear+Demo.html).
See [CLAUDE.md](CLAUDE.md) for the file mapping, fidelity notes, and the re-sync workflow.
