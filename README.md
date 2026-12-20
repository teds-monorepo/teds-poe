# Ted's POE

Path of Exile 2 trade helpers — saved trade searches with categorized Addition
stat groups and merged Result builder (Trade), combining categorized notable
enchants into one count group (Enchant Notable), skill gem level/quality/socket
& `+1` filter builder (Skill Gem), socketed Rune/Soul Core/Idol gear filter
builder with favorites (Socket), chain/cost maths (Exchange), trade league
selection (League) and data export/import (System). Next.js 14 (App Router),
React, Tailwind CSS. Data lives in the browser's `localStorage`.

Split out of `teds-tools`, whose server action this app keeps: the trade API
sends no CORS headers, so league and stat lookups run server-side first, with a
client fallback chain (`lib/poeClientApi.js`) through the browser extension and
bundled `public/poe/poe2-stats.json` snapshot.

## Run locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:4505.

## Deploy to Vercel

Import the repository; Vercel detects Next.js and needs no config or
environment variables. See `docs/deploy-poe.md` in the monorepo.

## Project structure

```
app/
  layout.js        root layout — the page owns the sub-sidebar shell
  page.js          `/` — the whole app: Trade / Enchant Notable / Skill Gem / Socket / Exchange / League / System
  actions.js       server actions: poe2 league list + stat display texts
  globals.css      Tailwind entry + base background
components/
  SubSidebar.js    sub-sidebar, SubItem, ContentPane — the two-column shell
  Modal.js         shared modal wrapper
  EmptyState.js    the empty-list placeholder
  TradePanel.jsx   Select / Addition / Result tabs, grouped configs, Reset seed
  MakerPanel.jsx   AdditionTab + ResultTab (bundled + saved stat groups merged with base trade)
  EnchantNotablePanel.jsx categorized notable enchants combined into one count group
  SkillGemPanel.jsx skill gem quality / sockets / exact level (+1 corrupted) builder
  SocketPanel.jsx  socketed Runes, Soul Cores, Idols filter builder with favorites
  ExchangePanel.jsx cost list, Duo / Triple chains, example rates
  LeaguePanel.jsx  league picker
  SystemPanel.jsx  export / import + runner-extension download
  TradeConfigRow.jsx, NumberField.jsx, Snippet.jsx
lib/
  usePoeData.js    ALL data reads/writes go through this hook (localStorage)
  poe.js           pure trade payload, snippet, Addition/Enchant Notable merge,
                   Skill Gem & Socket builders, Exchange maths and import/export helpers
  poeClientApi.js  client wrapper for league/stat lookups: server action → extension → bundled stats
  zip.js           store-only ZIP writer + downloadBlob — no zip dependency
public/poe/
  poe2-payloads.json          Trade seed (grouped by category)
  poe2-group-stats.json       Trade Addition stat-group library
  poe2-enchant-notables.json  Enchant Notable library
  poe2-sockets.json           Socketables library (Runes, Soul Cores, Idols…)
  poe2-exchange-cost.json     Exchange Cost seed
  poe2-stats.json             offline fallback snapshot of poe2 stat display texts
  extension/              MV3 extension: runs a Snippet against the trade API,
                          proxies league/stat fetches, and captures a search run
                          on the trade site for its popup to copy into a Trade config
docs/
  DESIGN.md        design tokens — read before touching styles
  DATA-MODEL.md    data shapes, seeds, backup format, Exchange maths
```

## Rules for changes in this repo

1. **Data access goes through `lib/usePoeData.js` only.** Don't read/write
   `localStorage` from a page or component. Bundled reference files the user
   never edits are the exception and live in `lib/`/`public/`.
2. **Keep the logic in `lib/poe.js` as pure functions** (input in, output out,
   no DOM/state); components only wire them to inputs and buttons.
3. **Keep the Next.js server** — do not add `output: 'export'`; `app/actions.js`
   is a server action and needs a runtime.
4. **Follow the Tailwind tokens** (`bg-panel`, `bg-panel2`, `border-border`,
   `text-muted`, `accent`…) rather than raw hex values. `tailwind.config.js`
   scans `app/` and `components/` only.
5. Anything touching `localStorage`/`window` needs `"use client"`.
6. Run `pnpm build` before calling a change done.
