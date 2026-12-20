# CLAUDE.md

Guidance for Claude (or any AI assistant) working in this repository.

## What this project is

Ted's POE — Path of Exile 2 trade helpers: saved trade searches with grouped
categories and Addition/Result merging (Trade), Enchant Notable (combine notable
enchant categories into one `count` group), Skill Gem (build skill gem
quality/socket/level and corrupted `+1` level filters), Socket (filter gear by
socketed Runes, Soul Cores, and Idols with favorites), the Exchange (cost list,
Duo/Triple chains, example rates), league selection and data export/import.
Next.js 14 (App Router), React, Tailwind CSS. Data lives in the browser's
`localStorage`.

This app was split out of `teds-tools`. It keeps the Next server because the
trade API sends no CORS headers: `app/actions.js` resolves the poe2 league list
and stat display texts server-side, with `lib/poeClientApi.js` falling back to
the browser extension and bundled `public/poe/poe2-stats.json` when the server
is blocked (e.g. Cloudflare on datacenter IPs).

Dark theme, blue accent (`accent`), purple for Trade Addition (`accent3`),
orange for Socket favorites (`accent4`), rounded cards, sub-sidebar + content
pane shell. See `docs/DESIGN.md` for the tokens.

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
  layout.js        root layout — the page owns the sub-sidebar shell, so no nav here
  page.js          `/` — sections in the sub-sidebar, panel in the content pane
  actions.js       server action: poe2 league list + stat texts (see lib/poeClientApi.js)
components/
  SubSidebar.js    SubSidebar / SubItem / ContentPane shell
  Modal.js         shared modal wrapper — reuse it for any new dialog
  EmptyState.js    empty-list text
  TradePanel.jsx   Select / Addition / Result tabs, grouped configs, Reset seed
  MakerPanel.jsx   AdditionTab + ResultTab (bundled + saved stat groups merged with base trade)
  EnchantNotablePanel.jsx categorized notable enchants → one deduplicated count group
  SkillGemPanel.jsx skill gem quality / sockets / exact level (+1 corrupted) builder
  SocketPanel.jsx  socketed Runes, Soul Cores, Idols filter builder + favorites
  ExchangePanel.jsx Exchange Cost / Duo / Triple / Example Rate
  LeaguePanel.jsx  league picker
  SystemPanel.jsx  export/import + runner-extension zip download
  TradeConfigRow.jsx, NumberField.jsx, Snippet.jsx
lib/
  usePoeData.js    ALL data reads/writes go through this hook
  poe.js           pure helpers: payloads, snippets, Addition/Enchant Notable merge,
                   Skill Gem & Socket builders, Exchange maths, import/export
  poeClientApi.js  client wrapper: server action → extension → bundled poe2-stats.json
  zip.js           store-only ZIP writer + downloadBlob — no zip dependency
public/poe/
  poe2-payloads.json, poe2-group-stats.json, poe2-enchant-notables.json,
  poe2-sockets.json, poe2-exchange-cost.json, poe2-stats.json
  extension/       MV3 extension: runs a Snippet against the trade API, proxies
                   league/stat fetches, and captures a search run on the trade
                   site (trade-hook.js + trade-bridge.js) for its popup to copy
                   out (popup.*). System tab zips it; the file list is
                   EXTENSION_FILES in lib/poe.js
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
