# CLAUDE.md

Guidance for Claude (or any AI assistant) working in this repository.

## What this project is

Ted's POE — Path of Exile 2 trade helpers: saved trade searches, the Maker
(merge stat groups into a search), Enchant Notable (combine notable enchant
categories into one `count` group), Skill Gem (build skill gem quality/socket/
level and corrupted `+1` level filters), the Exchange (cost list, Duo/Triple
chains), league selection and data export/import. Next.js 14 (App Router),
React, Tailwind CSS. Data lives in the browser's `localStorage`.

This app was split out of `teds-tools`. It keeps the Next server because the
trade API sends no CORS headers: `app/actions.js` resolves the poe2 league list
and stat display texts server-side.

Dark theme, blue accent (`accent`), rounded cards, two left sidebars (nav +
section list). See `docs/DESIGN.md` for the tokens.

## Commands

```bash
pnpm install
pnpm dev      # http://localhost:4505
pnpm build
```

No tests yet. Keep non-trivial logic pure in `lib/` so it stays testable.

## Project structure

```
app/
  layout.js        root layout — the page owns both sidebars, so no nav here
  page.js          `/` — sections in the sub-sidebar, panel in the content pane
  actions.js       server action: poe2 league list + stat texts (see lib/poe.js)
components/
  SubSidebar.js    SubSidebar / SubItem / ContentPane shell
  Modal.js         shared modal wrapper — reuse it for any new dialog
  EmptyState.js    empty-list text
  TradePanel.jsx   saved configs, stat-filter editor, console snippet
  MakerPanel.jsx   bundled + saved stat groups → one merged search
  EnchantNotablePanel.jsx categorized notable enchants → one deduplicated count group
  SkillGemPanel.jsx skill gem quality / sockets / exact level (+1 corrupted) builder
  ExchangePanel.jsx Exchange Cost / Duo / Triple / Example Rate
  LeaguePanel.jsx  league picker
  SystemPanel.jsx  export/import + runner-extension zip download
  TradeConfigRow.jsx, NumberField.jsx, Snippet.jsx
lib/
  usePoeData.js    ALL data reads/writes go through this hook
  poe.js           pure helpers: payloads, snippets, Maker/Enchant Notable merge,
                   Skill Gem filter builder, Exchange maths, import/export
  zip.js           store-only ZIP writer + downloadBlob — no zip dependency
public/poe/
  poe2-payloads.json, poe2-group-stats.json, poe2-enchant-notables.json,
  poe2-exchange-cost.json
  extension/       MV3 extension: runs a Snippet against the trade API, and
                   captures a search run on the trade site (trade-hook.js +
                   trade-bridge.js) for its popup to copy out (popup.*)
                   (the page fetch is CORS-blocked). System tab zips it;
                   the file list is EXTENSION_FILES in lib/poe.js
docs/
  DESIGN.md        design tokens — read before touching styles
  DATA-MODEL.md    data shapes, seeds, backup format, Exchange maths
```

## Rules for changes in this repo

1. **Data access goes through `lib/usePoeData.js` only.** Don't read/write
   `localStorage` directly from a page or component.
2. **Keep logic in `lib/poe.js` as pure functions** (input in, output out, no
   DOM/state). Components only wire them to inputs and buttons.
3. **Keep the Next.js server** — no `output: 'export'`; `app/actions.js` is a
   server action and the League tab would fall back to `FALLBACK_LEAGUES`
   without it.
4. **Follow the existing Tailwind tokens** (`bg-panel`, `bg-panel2`,
   `border-border`, `text-muted`, `text-accent`/`accent2`/`accent4`,
   `rounded-card`) instead of raw hex values. `tailwind.config.js` scans `app/`
   and `components/` only, so a class written elsewhere is never generated.
5. **Every page/component that touches `localStorage` or `window` needs
   `"use client"`.**
6. Before calling a change done, run `pnpm build` — it must compile cleanly.
7. The bundled JSON files in `public/poe/` are the seed/library data. Each
   tab's Export writes its own file back out, so a download can replace the
   file as it stands.
