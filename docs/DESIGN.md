# Design tokens

Source of truth: `tailwind.config.js` (colors) and the class patterns used
in `app/` and `components/`. Keep new UI consistent with these rather than
introducing new values.

## Color

| Token     | Hex       | Use                                              |
| --------- | --------- | ------------------------------------------------ |
| `bg`      | `#0b0e1a` | page background                                  |
| `panel`   | `#131729` | page card, outer surfaces                        |
| `panel2`  | `#171c33` | nested surfaces (config segments, sub-sidebar)   |
| `border`  | `#252b45` | all hairline borders                             |
| `text`    | `#e8eaf3` | primary text                                     |
| `muted`   | `#8891ab` | secondary text, labels, timestamps               |
| `accent`  | `#6c8bff` | primary actions, active nav, this app's accent   |
| `accent2` | `#3ecf8e` | a gain (Exchange `profit`), copied/saved state   |
| `accent3` | `#b17cff` | Trade Addition tab, chips, and added stat groups |
| `accent4` | `#ff9f5a` | Socket favorite star (`★`)                       |

The app uses `accent` for chrome and primary actions, `accent3` to distinguish
Trade's **Addition** groups from base trade filters, and `accent4` for Socket
favorites. `accent2` appears where it carries positive meaning: an Exchange
card's `profit` reads `text-accent2` when it gains and `text-red-400` when it
loses, and stays `text-muted` at zero. `text-red-400` is the only red, and the
only place a Tailwind default colour is used instead of a token — it marks a
failed form row, a rejected import or an unreachable trade API.

## Radius

- `rounded-card` (14px) — the page card
- `rounded-xl` — a config segment inside the page card
- `rounded-lg` — buttons, inputs, stat-group blocks
- `rounded-[9px]` — nav items, small icon badges

## Type

System font stack (Tailwind default `font-sans`). Sizes used:

- `text-[15px] font-semibold` — panel titles
- `text-sm font-semibold` — item titles
- `text-[13.5px]` — form inputs/buttons
- `text-[12.5px]` / `text-xs` — labels, secondary text
- `text-[11px]` — timestamps, chips, uppercase section labels
- `text-[10px]` — the Exchange card's cell captions, uppercase and tracked out
- `font-mono` (Tailwind's default mono stack) — payloads, snippets, hashes

## Layout

The app is a fixed-height shell (`h-screen overflow-hidden`) with independently
scrolling panes: the sub-sidebar stays pinned and only the content column
scrolls. There is no primary nav — this app has a single page, so the section
list _is_ the navigation.

- **Sub-sidebar** (`components/SubSidebar.js`): `w-60`, `bg-panel2`, right
  border, title plus a stack of `SubItem` rows (icon, label, optional sub-line,
  active state). One `SubItem` per section: Trade, Enchant Notable, Skill Gem,
  Socket, Exchange, League, System.
- **Content** (`ContentPane`): `flex-1 min-w-0 overflow-y-auto` with generous
  padding (`px-6 py-7 pb-16`). No max-width cap — the layout should fill the
  window at any desktop size. A page that manages its own scrolling turns the
  padding and scrolling off via its `padded`/`scroll` props, not by appending
  classes.
- **Cards**: `bg-panel border border-border rounded-card`, consistent internal
  padding (`px-4.5 pt-4.5 pb-4.5`).

## Sections

- **Trade**: three top-level tabs (`Select`, `Addition` in `accent3`, `Result`).
  `Select` groups saved configs by category (`General`, `Tablet`, `Jewels`,
  `Socket`, `Weapon`, `Armour`, `Accessory`). A config nests two levels of
  surface: the config itself is a `bg-panel2` `rounded-xl` segment inside the
  page's `bg-panel` card, and each of its stat-filter groups is a `bg-bg`
  `rounded-lg` segment inside that, with a `border-b` separating the group's
  title row from its stat rows. `Addition` lists your saved groups above the
  bundled library, filtered by category (`Prefix`, `Suffix`, `Implicit`,
  `Pseudo`, `Enchant`, `Other`). `Result` merges the selected base trade with
  ticked Addition groups, allows inline filter editing, JSON preview, `Update
Trade`, `Save as New`, `Copy`, and `Open With Extensions`.
- **Enchant Notable**: `Select` and `Result` tabs over categorized
  notable-enchant groups (`poe2-enchant-notables.json`). Each row is selectable
  and expandable; `Result` renders the combined 1-node `count` preview with
  `Count` min/max bounds, `Copy`, and `Open With Extensions`.
- **Skill Gem**: three `bg-bg` `rounded-xl` selector cards — Quality (`20%`,
  `23%`), Sockets (`1–5`), and Skill Gem Level (`Level 1`–`Level 20`, 5-column
  grid) with a `+1 Level (Corrupted)` toggle — followed by a `bg-panel2` JSON
  preview with `Copy` and `Open With Extensions`.
- **Socket**: `Select` and `Result` tabs over grouped socketables
  (`poe2-sockets.json`), with group pills, cross-group text filter, `Favorite`
  toggle (`★` in `accent4`), quick `Trade ↗` snippet modal per item/slot, and
  multi-select result chips.
- **Exchange**: the one section with a second level of navigation. A tab row
  (Duo Exchange / Triple Exchange / Exchange Cost / Example Rate) sits on a
  `border-b` at the top of the pane, each tab a `rounded-lg` pill using the
  active `SubItem` colours (`bg-accent/[0.14] border-accent/30`). Use the same
  pill row for any other section that outgrows a single view rather than adding
  more `SubItem`s to the sub-sidebar.

  A trade group (Duo and Triple alike) is the one place that breaks the
  wrapping-flex rule for tool rows: it is a CSS grid whose columns are the
  items and the rate counts between them, because a round's figures have to
  land under the exact item they describe. Columns do not reflow, so the grid
  carries a floor width and the card scrolls sideways rather than squashing
  when the pane is narrower than that. A round is a rate line over a figures
  line, a `border-t` rule separates the rounds and the totals that close the
  card, and anything read-only — a carried-over amount, an item already
  picked — draws as a dashed outline rather than the filled box an input uses,
  so the two are never confused.

- **League**: a list of leagues, the active one marked with a dot and the
  active row colours.
- **System**: export/import cards plus the runner-extension download and its
  numbered setup steps.

## Spacing

Tailwind's default scale is used, plus one custom step in
`tailwind.config.js`:

- `4.5` (1.125rem / 18px) — the standard card padding (`p-4.5`, `px-4.5`,
  `pt-4.5`) and panel gap (`mb-4.5`).

Note that Tailwind's _default_ scale stops at `3.5` and then jumps to `5`;
`4.5` only exists because it is declared in the config. Don't use `4.5` in
inline styles or new files without checking it resolves.

## Motion

Minimal — only hover states (`hover:border-accent`) and `disabled:opacity-*`.
Don't add entrance animations or hover effects beyond border/background color
changes; it would clash with the current restrained feel.
