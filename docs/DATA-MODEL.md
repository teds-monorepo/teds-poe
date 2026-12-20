# Data model

## Current shape (localStorage, via `lib/usePoeData.js`)

```ts
type TradeConfig = {
  id: string;
  name: string;
  group: string; // one of TRADE_GROUPS; defaults to "General"
  date: string;
  payload: object; // the raw Path of Exile trade POST body, stored verbatim
};

type MakerGroup = {
  id: string;
  name: string;
  group?: string; // optional category from MAKER_CATEGORIES ("Prefix", "Suffix", …)
  date: string;
  payload: object;
};

type ExchangeCost = {
  id: string;
  name: string; // e.g. "Divine Orb"
  group: string; // one of EXCHANGE_GROUPS; "Other" when missing/unrecognised
  // "Fragment" (singular) is an alias folded onto "Fragments" — see normalizeExchangeGroup
  cost: number | null; // price in one shared unit; null = not priced yet
};

// A rate is a ratio of two numbers — see `normalizeRatePair`: `a` is what the
// rate buys, `b` what it pays, and the rate itself is `a / b`.
type RatePair = { a: number | null; b: number | null };

// A Duo group: two trades chained through two items — A → B → A. Each round has
// its own rate, and only the first round's amount is stored: the second spends
// what the first bought.
type DuoGroup = {
  id: string;
  aName: string; // item names, held rather than ids (see the Exchange section)
  bName: string;
  rateAtoB: RatePair; // round 1: how many B per how many A
  rateBtoA: RatePair; // round 2: how many A per how many B
  totalA: number | null; // what round 1 spends
};

// The same chain with a third item and a third round: A → B → C → A.
type TripleGroup = {
  id: string;
  aName: string;
  bName: string;
  cName: string;
  rateAtoB: RatePair;
  rateBtoC: RatePair;
  rateCtoA: RatePair;
  base: number | null; // what round 1 spends
};

type DB = {
  tradeConfigs: TradeConfig[];
  makerGroups: MakerGroup[];
  exchangeCosts: ExchangeCost[];
  duoGroups: DuoGroup[];
  tripleGroups: TripleGroup[];
  socketFavorites: string[]; // favorited socketable item names
  poeLeague: string; // league the POE trade searches run against
};
```

The two group types are the same row with a different number of items, and
nothing in the code treats them separately: `CYCLE_SHAPES` in `lib/poe.js` names
the fields each one carries — `itemFields`, `rateFields`, `amountFields` — and
the importer, the data layer and the card all read that one table. Adding a
four-item chain would mean adding a shape there, not a second copy of
everything. The two shapes' amount fields are named differently for historical
reasons (`totalA` on Duo, `base` on Triple) and mean the same thing: what the
first round spends.

`payload` is kept exactly as pasted — nothing normalises it — so a config can
be copied straight into or out of the console snippet (see `lib/poe.js`). It is
not league-specific; the league comes from `poeLeague`.

A config's stat filters are **not** stored, only the ids inside `payload`. The
trade site's display text for an id (`explicit.stat_3299347043` → "# to maximum
Life") lives in an ~850 KB table on the trade API, which the browser can't read
directly (CORS). `getStatTexts` in `lib/poeClientApi.js` resolves requested ids
through a three-step fallback: `fetchStatTexts` in `app/actions.js` (memoised
server-side), then the browser extension (`FETCH_POE2_STAT_TEXTS`), and finally
the bundled `public/poe/poe2-stats.json` snapshot. An unresolvable id falls back
to the raw id.

Everything is stored as one JSON blob under `localStorage["teds-poe-data"]`.

### Where the data came from

This app was split out of `teds-tools`, which kept all of its collections in one
`localStorage["teds-tools-data"]` blob. This app starts from an empty store and
seeds itself from the bundled files below; existing tools data is not imported
automatically. To carry old data over, use the **System** tab's export in
`teds-tools` (it already wrote only the POE collections) and its import here —
`parsePoeImport` accepts the same `scope: "poe"` format.

### Keys

| Key                        | Purpose                                                        |
| -------------------------- | -------------------------------------------------------------- |
| `teds-poe-data`            | the DB blob                                                    |
| `teds-poe-seeded`          | trade configs have been seeded from `poe2-payloads.json`       |
| `teds-poe-exchange-seeded` | exchange costs have been seeded from `poe2-exchange-cost.json` |

These keys are **distinct on purpose** — the tools app had a bug where a seed
flag was named identically to the DB key, which deleted the whole database on
every load. Anything that touches these keys must be checked against the
constants at the top of `lib/usePoeData.js`.

## Numeric boxes

Every editable number in the app goes through `components/NumberField.jsx`,
which commits on blur or Enter rather than on every keystroke — typing "100"
should save once, not also "1" and "10" on the way there. A `null` value shows
as empty, meaning "not set" rather than 0.

Its `group` prop switches a box to thousands-grouped display. That needs a
`type="text"` input, because a `type="number"` box cannot hold a comma: grouped
boxes show the formatted figure at rest and the plain digits while they have
focus, and are read back through `parseNumberField`. `groupNumber` does the
grouping without touching the digits, unlike `formatRate`, whose significant
figures would round a stored value's display away from what is actually stored.

**`disabled` exists at both levels and they are independent.** On a stat group
it switches the whole group off, on a filter just that stat; neither clears the
other, and a filter inside a switched-off group stays enabled in the payload.
Clearing a flag deletes the key rather than writing `false`, so a payload keeps
the shape it arrived in. `summarizeTradeConfig` counts a filter as in play only
when neither it nor its group is disabled, and reports the two counts
separately ("… · 1 group off · 1 disabled · any").

A `weight` group's per-stat weights are **not** editable from the UI. The key
the trade API expects for them is unverified: weighted-sum groups are rejected
anonymously ("Query is too complex"), so the format can't be probed without a
logged-in session. Weights can still be set by editing the payload JSON.

## Backup format

The System sub-tab exports and imports every collection. `buildPoeExport` writes
it, `parsePoeImport` validates it, and the data layer applies it through
`replacePoeData`.

```ts
type PoeExport = {
  app: 'teds-poe'; // informational; not validated on import
  scope: 'poe'; // guards against importing some other JSON
  version: number; // POE_EXPORT_VERSION (10); a newer one is refused
  exportedAt: string; // ISO
  poeLeague: string;
  tradeConfigs: TradeConfig[]; // full payloads, groups, ids and dates included
  makerGroups: MakerGroup[]; // since version 2 (group field since version 10)
  exchangeCosts: ExchangeCost[]; // since version 3
  duoGroups: DuoGroup[]; // since version 3
  tripleGroups: TripleGroup[]; // since version 4
  socketFavorites: string[]; // since version 10
};
```

Version 2 added `makerGroups`, version 3 the Exchange `exchangeCosts` and
`duoGroups`, version 4 `tripleGroups`, version 5 the `group` field on each
Exchange cost (which an older file simply leaves off, defaulting to "Other"),
version 6 the A/B split of each rate (a rate is a `{ a, b }` pair, and
`normalizeRatePair` still reads a single number from an older file), version 7 a
traded amount on each Duo group in place of the single `base` it used to invest,
version 8 the two tabs' chained rounds (a rate per round and one amount per
group), version 9 the `group` category on `tradeConfigs`, and version 10
`socketFavorites` plus the optional `group` category on `makerGroups`. A file
from before those imports with the amounts blank; a leftover `totalB` from
version 7 is ignored. An older file still imports;
`parsePoeImport` reports every collection added after the file was written as
**null rather than `[]`** so `replacePoeData` can tell "this backup predates it"
from "this backup has none", and leaves the stored collection alone in the first
case. `MakerGroup` payloads are the same trade POST bodies as trade configs — see
the Trade Addition & Result section below for what the group holds.

`parsePoeImport` **throws** (one message for the caller to show) on anything
that isn't a POE export, and validates each config has a name and a payload
object. It passes ids and dates through as-is, possibly missing: `replacePoeData`
assigns `cryptoId()` to any id that is absent or that collides with one already
in the batch, and `todayStr()` to any missing date — id generation stays in the
data layer rather than in `lib/poe.js`. Import **replaces** the data rather
than merging.

## Seeds and bundled files

**Trade configs are seeded** from the bundled `public/poe/poe2-payloads.json`,
which is grouped by category (`{ [group]: { [name]: payload } }`, with legacy
flat `{ [name]: payload }` also accepted by `parseBundledTradePayloads`).
The seed runs under `teds-poe-seeded`. Once seeded, the stored copy is
authoritative: the flag means the seed never runs again, so a deleted config
stays deleted rather than returning, and a name already saved is skipped, so a
seed never overwrites a config the user has edited. The **Reset seed** button in
Trade calls `resetTradeSeed()`, which re-fetches `poe2-payloads.json` and
replaces `tradeConfigs` with a fresh copy of the seed. The flag is set only
after a successful fetch, so a failure (offline, or a bad file) retries on the
next load instead of being stranded.

The file is **fetched on every load**, not just the first: the hook returns it
as `bundledPayloads` (a name → `{ payload, group }` map) so the Trade tab can
tell a config that still matches the file from one the user has changed. That
split is derived, not stored — `splitBundledConfigs` in `lib/poe.js` compares
each saved config against the file by name, **group, and payload**, so editing a
seeded config (a bound, a group, the JSON, its name) moves it under "Your
configs" with no migration and no flag, including for configs seeded long before
the split existed. The two sections are labelled only when both have rows, and
your own configs come first.

**A bundled config has no ×**, the same as a bundled Addition group: it is the
app's data, and deleting the stored copy would only bring it back the next time
that name is missing from storage. Editing one takes it over — it stops matching
the file, moves to "Your configs", and is deletable from there.

Other read-only bundled libraries (never seeded into `usePoeData`):

- `public/poe/poe2-group-stats.json` — Trade **Addition** stat-group library
  (`name → payload`), fetched and validated with `parseBundledPayloads`.
- `public/poe/poe2-enchant-notables.json` — **Enchant Notable** library of
  categorized `enchant.stat_2954116742|*` notable groups (`name → payload`).
- `public/poe/poe2-sockets.json` — **Socket** library (`group → item[]`),
  validated with `parseBundledSockets` and exported via `buildSocketsExport`.
- `public/poe/poe2-stats.json` — offline snapshot of poe2 stat display texts
  used as the last-resort fallback in `lib/poeClientApi.js`.

**Exchange costs are seeded** from `public/poe/poe2-exchange-cost.json`, the
same one-time way, under `teds-poe-exchange-seeded`. The file is a
group → { name → price } map and is read by `parseExchangeCosts`, which returns
`null` for a blank price and throws on anything else non-numeric. Unlike the
payload file it is **not** kept in hook state: every row is editable and
deletable, seeded ones included, so there is no bundled/own split to draw.

The file is a snapshot of the in-game **Currency Exchange gold cost** table
(poe2db's `Currency_Exchange` page), one entry per market-tradable item across
all fourteen of its tabs. The seed only ever adds names the browser doesn't
already have, so re-copying the table in updates the file for a fresh browser
and leaves an existing one's edited and deleted rows alone.

Each tab's `Export .json` writes its own file back out, so a download can
replace the file in `public/poe/` as it stands.

## Trade Addition & Result

`mergeTradePayloads(entries)` in `lib/poe.js` folds the selected base Trade
config (if any) and ticked **Addition** entries into one payload in the
**Result** tab: the **first entry in order** is the base, every other entry's
`query.stats` groups are appended in order, and each other `query` filter
section (`type_filters`, …) is merged with the base keeping any key it already
set. `status`, `sort` and `name` stay the base's — they describe the search, not
a selected group. Groups keep their own `disabled` flag, so a merge never
silently switches part of a search on or off. The result can be edited inline,
run via `Copy` / `Open With Extensions`, saved back onto the base config
(`Update Trade`), or saved as a new config (`Save as New`).

**The Addition list is `makerGroups` first, then the bundled file.** A saved
group shadows a bundled entry of the same name, and `+ New group` refuses a
duplicate name so the list stays keyable and `Export .json` can't silently
overwrite an entry.

Addition groups are added from Trade → **Addition** (`+ New group`), which takes
a name, category (`MAKER_CATEGORIES`), and a pasted trade payload, lists that
payload's `query.stats` groups, and stores the payload narrowed to the chosen
one (`pickStatGroup`). `Export .json` writes the whole list back out through
`buildPayloadMap` as `poe2-group-stats.json`.

**Trade → Select exports through `buildTradePayloadMap`**, writing all saved
configs grouped by `TRADE_GROUPS` (with user edits winning over same-named
bundled copies) as `poe2-payloads.json`.

## Enchant Notable

`mergeEnchantNotables(entries, { min, max })` in `lib/poe.js` differs from
`mergeTradePayloads`: instead of appending each selected entry as its own
`query.stats` group, it flattens every active filter across the selected
categories into **one `count` stat group** and deduplicates by `filter.id` (a
notable passive can belong to multiple categories). `min` defaults to `1` and
`max` is optional, edited via `NumberField` in the **Result** tab.

Stat display texts (`Allocates …`) are resolved lazily via `getStatTexts` only
when a category row is expanded, so opening the tab does not request all 960
notable ids up front. The combined search is run via `Copy` or `Open With
Extensions`; the tab stores no collection of its own in `usePoeData`.

## Skill Gem

`buildSkillGemPayload({ level, quality, sockets, plusOne })` in `lib/poe.js`
builds a POE2 Skill Gem trade payload (`type_filters.filters.category = { option: "gem.activegem" }`)
from three selector groups:

- **Quality** (`SKILL_GEM_QUALITIES`: `20`, `23`) → `type_filters.filters.quality = { min }`.
- **Sockets** (`SKILL_GEM_SOCKETS`: `1–5`) → `misc_filters.filters.gem_sockets = { min }`.
- **Skill Gem Level** (`SKILL_GEM_LEVELS`: `1–20`) → `misc_filters.filters.gem_level = { min: level, max: level }` (exact level).
- **+1 Level (Corrupted)** (`plusOne`) → sets `misc_filters.filters.corrupted = { option: "true" }`, shifts `gem_level` to `level + 1` (min = max), and for base levels `1–19` caps `req_filters.filters.lvl = { max: SKILL_GEM_REQ_LEVELS[level] }` because a corrupted `+1` gem keeps its base level's character level requirement while its gem level rises by 1 (Lv 20+1 searches `gem_level: 21` directly).

Like Enchant Notable, the tab stores no collection of its own in `usePoeData`;
generated filters are run via `Copy` or `Open With Extensions`.

## Socket

`buildSocketPayload(selectedSlots, { min, max, category, includeValues })` in
`lib/poe.js` builds a trade payload for gear socketed with selected Runes, Soul
Cores, or Idols from `public/poe/poe2-sockets.json`:

- A single selected slot builds an `and` stat group; multiple slots merge shared
  stat ids using the widest bounds into one `count` group.
- When every selected slot shares the same equipment `category`, `type_filters`
  sets `category` automatically (`resolveSocketCategory`).
- Favorited item names are stored in `db.socketFavorites` via
  `toggleSocketFavorite(name)` and included in System backups.

## Exchange

The Exchange sub-tab has four tabs of its own: **Exchange Cost**, **Duo
Exchange**, **Triple Exchange** and **Example Rate**. The first three share the
`exchangeCosts` collection — a price list the trade tabs pick their items out of
and price their rounds at.

An `ExchangeCost` is a name, a group and a cost. The cost is a price in one
shared, unnamed unit, so only the ratios between entries carry meaning — `cost`
may be `null` for an item that has been added but not priced, which just means the
rounds that touch it can't be valued. Nothing in the tab assumes a particular
currency.

The **Exchange Cost tab** splits its list into the buckets in
`EXCHANGE_GROUPS` — Currency, Essences, Delirium, Breach, Abyss, Atziri's Temple,
Fragments, Runes, Ritual, Soul Cores, Idols, Uncut Gems, Expedition, Gems — one
sub-tab each, plus a trailing Other. The fourteen named buckets are the tabs the
in-game Currency Exchange shows, so a row is filed the way the game files it;
Other is only the fallback and a fresh seed never writes it.
`group` is one of those; `normalizeExchangeGroup` folds anything missing or
unrecognised (an older saved row, a hand-edited file) into "Other", and maps the
one group name an earlier split used — singular "Fragment" — onto "Fragments" so
a browser seeded before that split keeps its rows in the right tab. The add form
writes into the group whose sub-tab is active. Names stay unique across the whole
list, since the trade tabs look items up by name regardless of group.

**A trade group is a chain of trades** through the cost list back to where it
started — two trades for a Duo group (A → B → A), three for a Triple one
(A → B → C → A). Each round spends one item and buys the next, and **each round
carries its own rate**: the rounds are not readings of one another, which is
exactly what lets a chain make or lose anything — a chain whose rates undid each
other would land back where it started.

A rate is stored as a `RatePair`, the way every rate in this section is: `a` is
what the rate buys, `b` what it pays, and `rateFromPair` reads the quotient
`a / b`. The card types them the way the market reads — "5 : 10", five of the
row's left item for ten of the right — so `pairFromRateCell` is the one place
that order is swapped.

The group stores the shape's fields and nothing more: `itemFields` name the
items, `rateFields` one round each, and `amountFields[0]` is what the first round
spends. Every later round spends what the one before it bought, so no other
amount is stored.

`chainRun({ spent, rounds })` walks the chain. `rounds` is one entry per round in
order, each carrying the rate it goes at and the Exchange Cost list's price of
the item it buys; `duoRound` is the one-round step — what was spent becomes
`spent × rate`, priced at the list. It returns each round's own `spent` / `got` /
`gold`, every round's goods added up (`totalGold`), the round trip's `profit` —
what the last round ends holding, less what the first round spent, both being the
first item — and `goldPerProfit`: `totalGold` over that profit, the gold tied up
for each one made, which is what makes two flips of different sizes comparable.
"Gold" is whatever unit the cost list prices in; only the ratio matters.

`roundAmounts({ got, spent })` answers the closest whole-number trade in the
same ratio whose spent side stays at or below `spent` (e.g. 42.86 for 100 at 3:7
is 42 for 98), falling back to the smallest whole-number pair when `spent` is
below one unit of that ratio (9.5 for 1 is 19 for 2). It walks the ratio as a
continued fraction to find the shortest exact fraction, then scales it up to
`floor(|spent| / k)` (at least 1). It is a suggestion the card shows beside the
working — nothing stores it, and nothing is derived from it.

Every figure is null until the inputs it needs are filled in — a round that can't
be worked out carries null and so does every round after it, and `goldPerProfit`
is null on a break-even chain, where dividing by the zero profit would only
produce an infinity — so a half-filled card leaves its cells quiet rather than
printing figures it hasn't earned.

**Both tabs draw the same card** — `ChainCard`, driven by the group's shape —
as one round per pair of lines, with a rule between the rounds and another before
the totals:

- the **rate line**: the item being bought (a picker the first time it comes up,
  its name read-only after that) at the left edge, the count got beside it, the
  count spent across the mid-line, and the item being spent — picked on this line
  only in the first round.
- the **figures line**: **cost**, what the round's goods are worth at the list
  with the bought item's listed price after it in brackets (`9,600 (160)`);
  **get**, how much the round buys; and **spent**, which is the first round's
  typed amount and every later round's carried-over amount, read-only. Each
  amount cell carries two boxes, captioned for what they are — **get** beside
  **suggest get**, **spent** beside **suggest spent**: what the round works out
  to, and `roundAmounts`' answer — the closest whole-number trade in the same
  ratio at or below `spent` (falling back to the smallest whole-number pair when
  `spent` is below one unit, so 9.5 for 1 reads as 19 for 2). It is one suggestion
  for the round, so both cells show the same pair, each its own side.
- the **totals**: `total cost`, `profit` (green or red) and `gold / profit`, with
  the group's remove button.

Which cells are pickers follows the shape rather than the tab: an item is picked
in the round it first appears in — the bought side of rounds 1…n−1, and the spent
side of round 1 — and named read-only everywhere else, so every item a group
stores is reachable from the card and none is offered twice. Read-only cells draw
as a dashed outline instead of the filled box the inputs use, so nothing that
can't be typed into reads as a field.

The card is one CSS grid (`chainGrid`) with four columns, so each round's figures
land under the item they describe. The columns are `minmax(0,…)` so a long figure
truncates rather than pushing the card wide, and the grid carries a floor width
the wrapper scrolls against when the pane is narrower than that.

**The Example Rate tab holds no data at all.** Its rows are `EXAMPLE_RATES` in
`lib/poe.js` — a ladder of rates written into the code so the cards can be read
against figures that don't depend on anything the user has entered.

A row is a pair of counts — `b` on the left, `a` on the right, each shown in a
read-only box — and the tab puts the rate between them divided through to a
single right-hand one: `3 ── 0.60 : 1 ── 5`. That figure is written to a fixed two
decimals (`formatRateFixed`, not `formatRate`'s significant figures), so every row
is the same shape and lines up under the one above. The list is written in order
of that rate, and every row is a fraction rather than a whole number, so a rate a
card lands on can be placed between two of them. The tab renders the list in the
order it is given; nothing is addable or editable, so reshaping the ladder is a
code change to that list and a reordering of it.

**Trade groups name their items rather than referencing their ids.** The chain is
what the group means, so an export reads as the chain it describes and a group
survives a cost list that is still being edited. The cost list calls
`updateExchangeCost`, which rewrites the name in every trade group that used it —
both tabs, every item field of the shape; a group whose item is _deleted_ keeps
its name and is marked rather than dropped.

## The hook contract

`usePoeData()` returns:

```js
{
  ready,        // bool — false until localStorage has been read (avoids SSR mismatch)
  tradeConfigs, makerGroups, exchangeCosts, duoGroups, tripleGroups,
  socketFavorites, poeLeague, bundledPayloads,
  addTradeConfig({ name, payload, group }),
  updateTradeConfig(id, patch),
  removeTradeConfig(id),
  resetTradeSeed(),
  addMakerGroup({ name, payload, group }),
  removeMakerGroup(id),
  addExchangeCost({ name, cost, group }),
  updateExchangeCost(id, patch),   // a rename cascades to every trade group
  removeExchangeCost(id),
  addDuoGroup({ aName, bName }),        // amounts and rates start blank
  updateDuoGroup(id, patch),
  removeDuoGroup(id),
  addTripleGroup({ aName, bName, cName }),
  updateTripleGroup(id, patch),
  removeTripleGroup(id),
  toggleSocketFavorite(name),
  setPoeLeague(league),
  replacePoeData({ tradeConfigs, poeLeague, makerGroups,   // the last five are
                   exchangeCosts, duoGroups, tripleGroups, // optional
                   socketFavorites }),
}
```

Both trade-group collections are built by one `cycleCrud` machine inside the
hook, driven by the tab's `CYCLE_SHAPES` entry, and the hook just hands out the
results under their own names. An add takes the shape's item names and leaves its
rates and amounts null, so a new group starts empty and the card fills it in.

The collections are all read with `|| []` / `|| DEFAULT_LEAGUE` so data saved
before they existed still loads. `replacePoeData` only rewrites `makerGroups`,
`exchangeCosts`, `duoGroups` and `tripleGroups` when the import carries them —
passed as null by an older export, they are left as they are.

**Call the hook once per page.** Each instance holds its own `db`, and every
write persists a whole-object read-modify-write of `teds-poe-data`. `app/page.js`
therefore calls it once and passes the collections and callbacks into
`components/*` as props.

Pages only ever call this hook — never `localStorage` directly. This is the
seam to change when moving to a real backend.

Not everything belongs in here: `EXAMPLE_RATES` and other static reference data
are plain exported arrays rather than hook-backed collections. Anything the user
creates, edits or deletes goes through the hook.

## Moving from localStorage to a real database

Keep the hook's return shape identical so no component needs to change.

1. Add a database (Vercel Postgres, Vercel KV, or Supabase are the easiest
   fits for a Vercel deploy).
2. Add API routes for each collection.
3. Rewrite `lib/usePoeData.js` internals to fetch those routes; keep the seed
   logic server-side or as a migration.
4. If multiple people will use this, add auth and scope every query to the
   signed-in user.
