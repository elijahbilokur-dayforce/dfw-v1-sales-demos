# CLAUDE.md — Dayforce Flex Work V1

Project-wide instructions for every Claude session working in this repo.

This repo is **Flex Work V1 only**. The V2 app, the `prototype/`
staging area, the `Sales/` track and every Everest design-system asset
have been removed. The Flex Work V1 app is the **baseline** — it boots
from the root `index.html`. There is one app and one changelog.

---

## 📒 Changelog contract (non-negotiable)

There is exactly one changelog, and it is the single source of truth
for what shipped, when, and why:

```
./Flex Work V1 Changelog.html
```

It self-updates by being edited as part of every change — there is no
other mechanism, and there is no second changelog. The file is shared
across every chat, every user, every session.

### When to update it

Update the changelog **in the same turn** that you ship any of:

- A new page, panel, modal, or major route
- A new feature flag or configuration surface
- A behavioural change a user would notice (workflow, copy, layout)
- A removal or deprecation
- A non-trivial bug fix that changed observable behaviour

Pure refactors, comment-only edits, or token-renames with no visible
effect can be skipped.

### How to update it

1. Open `Flex Work V1 Changelog.html`.
2. If today's `<section data-day="YYYY-MM-DD">` already exists at the
   top of `<main>`, **prepend** a new `<li class="cl-entry">` to its
   `<ul class="cl-list">` so the newest change sits first.
3. Otherwise, **prepend a new `<section data-day="YYYY-MM-DD">`**
   ahead of the most recent one, with today's date as a human-readable
   `<h2 class="cl-day-date">` and the weekday in `<div class="cl-day-weekday">`.
4. Use the existing entry markup. Note `data-author` on the `<li>`
   AND the matching `Author:` span — both must carry the same name:
   ```html
   <li class="cl-entry" data-author="Dominic Esposito">
     <span class="cl-tag cl-tag--add">Add</span>
     <div class="cl-entry-body">
       <h3 class="cl-entry-title">Verb-led title in sentence case</h3>
       <p class="cl-entry-detail">One sentence of plain context.</p>
       <div class="cl-entry-meta">
         <span>Area · vX.YZ</span>
         <span class="cl-entry-author">
           <span class="cl-avatar" data-author-avatar="Dominic Esposito">DE</span>
           Dominic Esposito
         </span>
       </div>
     </div>
   </li>
   ```
5. **Screenshots (optional, propose-and-override).** Propose the 1–3
   screenshots that best show the change as a `<div class="cl-shots">`
   inside `.cl-entry-body`, between the detail and the meta row — one
   `<figure class="cl-shot">` per image, each with an
   `<img class="cl-shot-thumb" src alt loading="lazy">` and a one-line
   `<figcaption>`. Every reader can override a proposed shot in place
   (hover a thumbnail → replace with their own image or revert),
   persisted per entry in the browser — so never block a ship on a
   screenshot, and omit the block entirely if nothing illustrates the
   change.
6. Tag values: `cl-tag--add` (new), `cl-tag--change` (modified),
   `cl-tag--fix` (bug), `cl-tag--remove` (deleted), `cl-tag--system`
   (repo/infra/docs).
7. **Author**: stamp every entry with the human teammate the session
   belongs to. The team is **Dominic Esposito**, **Elijah Bilokur**,
   and **Dmitry Grechko** — these are the only valid authors. Never
   write "Claude" as the author, and do not invent new names. If the
   session owner has not identified themselves, ask before writing the
   entry. If the team genuinely grows, add a chip color to the
   `AUTHORS` map at the bottom of the changelog so the new teammate's
   avatar gets a distinct hue.
8. For feature-sized changes, bump:
   - The `<b>Current version</b>` value in the header (next `v0.NN`).
   - The `<time datetime>` and visible text on `<b>Last updated</b>`.

### Voice & format

- Sentence case for changelog titles and details — *"Added supplier
  funding rules"*, not *"Added Supplier Funding Rules"*.
- No emoji. No exclamation marks. Plain digits for numbers.
- Title: verb-led, 6–12 words.
- Detail: one sentence. What changed and why a user would care. No
  marketing copy, no hedging.
- Area in meta: the surface or page (`Agencies`, `Settings → Pricing`,
  `Repo`).

### Do not

- Do not fork the changelog into per-feature files. One changelog.
- Do not create a `CHANGELOG.md` alongside the HTML — the HTML is
  canonical and is linked from the app's footer.
- Do not silently rewrite historical entries. If an old entry is
  wrong, add a new `cl-tag--fix` entry referencing it.
- Do not reintroduce a second changelog (no V2 log, no per-prototype
  log) — that structure is gone.

---

## The app

A vanilla-JS **single-page app** (no React, no Babel). `index.html` is
the only entry point and runs every state, page and role from one page.

**Load order (matters):**
`core.js` (the `window.V1` namespace: helpers, nav models, roles, page
registry) → `chrome.js` (top bar + sidebars) → `pages/rate-engine.js`
(shared data + math layer, loads before its consumers) →
`pages/<feature>.js` modules that register `V1.pages.<id> = { render,
wire }` → `app.js` (state, router, wiring; boots last).

**CSS** is scoped under `.proto-app`: the shared shell is
`styles-prototype.css`; each page gets its own `styles-<feature>.css`
loaded from `index.html`.

**IA (V1 sidebar):**
- Top bar: Dayforce Flex Work wordmark (left), notification bell + "AC"
  avatar (right).
- Left sidebar: a search pill (`Search` + ⌘K), then the primary nav —
  **Dashboards · Leads · Clients · Workforce · Jobs · Agencies ·
  Timesheets · Settings**. Clients / Workforce / Jobs / Agencies carry
  an expand chevron. Active item = blue-50 fill, blue-400 text + 3px
  blue left rail.
- **Settings** opens its sub-nav as a flyout (clicking Settings reveals
  it without leaving the current page; clicking outside returns to the
  main menu, picking an item navigates in). The sub-nav has a `Back to
  app` row, then grouped sections **Policies** (Accreditations, Attire,
  Cancellation Policy, Holiday Pricing) · **Configuration** (Markets,
  Sectors, Districts, Positions, Organization, Payroll, Partners,
  Algorithm, Automation Config) · **Users** (Users, Demo Users) ·
  **Other** (Enterprise Organizations, Client Feedback Options,
  Dayforce/Ideal Flex Work App Options, Promo Codes, Guides, Referrals,
  Terms And Privacy), and a `Collapse sidebar` footer. The Settings
  sub-nav is the one surface in the app that renders the **Everest**
  icon set — inline SVGs from `everest-icons.js` (sourced from
  `vendor/everest-icons/`), recolored to the nav's default/active color.
- **Pricing** (the rate-automation page) is no longer a Settings sub-nav
  item; it is reached via **Agencies → Bright Staffing → Pricing Configuration
  Contract → Open rate automation** (and the `go-pricing` action). Its
  page module and route remain wired.

**What's clickable** (everything else is inert chrome that answers with
a "… isn't part of this prototype" toast):
- **Agencies** → Bright Staffing agency detail: contract-dates bar, agency
  hero (logo, address, GUID + copy, activation date, N/A stat trio) and
  expandable cards (Agency Details, Pricing Configuration Contract,
  Cancellation Policy, Users, Comments, Logs) + Deactivate link.
- **Settings → Pricing** → the rate-automation upload flow: download a
  pre-filled `.xlsx` rate-card template, then drag/drop or browse a real
  `.xlsx`/`.xls`/`.csv` file. Parsing uses **SheetJS** from CDN
  (`cdn.sheetjs.com`) with a CSV fallback; the parsed rows preview in a
  table and "Apply rate automation" confirms with a success banner.

---

## Design system & content rules

- Visual style: **Flex Work V1** design system. Tokens live in
  `vendor/v1-tokens.css` (Dayforce Blue `#3067db`, Gilroy for
  display/headings/buttons, Helvetica for body/data, pill buttons, 24px
  cards, cool-gray neutrals). Icons are **FontAwesome 5 Solid**
  (`vendor/fontawesome/`). **Never invent hex** — use the V1 tokens.
- The repo is self-contained under `vendor/` — there is no Everest
  stylesheet and no `../` reference anywhere. Do not reintroduce one.
- Content: per the V1 system, **Title Case for buttons and field
  labels**, sentence case for descriptions/helper text; domain
  vocabulary (candidates, applicants, workers, talent, tiers,
  accreditations, bookings, shifts, agencies, markets, districts,
  sectors, MA score, worker score, saved searches). No emoji in product
  copy. Digits for numbers.
- Version markers like `v0.77`, `v0.78`, … may appear as comments
  anchoring the spec phase a module belongs to. Keep this convention
  when introducing new feature groups.
