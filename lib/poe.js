/**
 * Pure helpers for the POE Tools → Trade section.
 *
 * A saved trade config stores the raw POST body that pathofexile.com's trade
 * API expects, exactly as the reference payload files do, so a config can be
 * pasted in verbatim and nothing here re-normalises it. See docs/DATA-MODEL.md.
 */

export const DEFAULT_LEAGUE = 'Standard';

export const DEFAULT_TRADE_GROUP = 'General';
export const TRADE_GROUPS = [DEFAULT_TRADE_GROUP];

export function normalizeTradeGroup(group) {
  return TRADE_GROUPS.includes(group) ? group : DEFAULT_TRADE_GROUP;
}

export const MAKER_FEATURE_GROUPS = [
  {
    id: 'weapon',
    label: 'Weapon',
    categories: [
      'Sceptre',
      'Wand',
      'Staff',
      'Bow',
      'Crossbow',
      'Quarterstaff',
      'Spear',
      'One Hand Mace',
      'Two Hand Mace',
      'One Hand Sword',
      'Two Hand Sword',
      'Dagger',
      'Talisman',
    ],
  },
  {
    id: 'armour',
    label: 'Armour',
    categories: ['Gloves (STR)', 'Boots (STR)', 'Tower Shield'],
  },
  {
    id: 'jewellery',
    label: 'Jewellery',
    categories: ['Belt', 'Ring', 'Amulet'],
  },
  {
    id: 'jewels',
    label: 'Jewels',
    categories: ['Jewels'],
  },
  {
    id: 'flask',
    label: 'Flask & Charm',
    categories: ['Charm', 'Life Flask', 'Mana Flask'],
  },
  {
    id: 'other',
    label: 'Other',
    categories: ['Suffix', 'Pseudo', 'Enchant', 'Other'],
  },
];

export const MAKER_CATEGORIES = MAKER_FEATURE_GROUPS.flatMap((g) => g.categories);

export function makerGroupCategory(entry) {
  if (entry && MAKER_CATEGORIES.includes(entry.group)) return entry.group;
  const name = (entry && entry.name) || '';
  const match = name.match(/^\[([^\]]+)\]/);
  if (match) {
    const tag = match[1].trim().toLowerCase();
    const found = MAKER_CATEGORIES.find((c) => c.toLowerCase() === tag);
    if (found) return found;
  }
  return 'Other';
}

/**
 * Baked list so the League tab is usable with no network call. The live list
 * is fetched on demand (app/actions.js) because the trade API blocks
 * browser reads.
 */
export const FALLBACK_LEAGUES = [
  'Conquerors of Wraeclast',
  'HC Conquerors of Wraeclast',
  'Standard',
  'Hardcore',
];

const TRADE_ORIGIN = 'https://www.pathofexile.com';

const TRADE_API_BASE = `${TRADE_ORIGIN}/api/trade2/search/poe2`;
const TRADE_SEARCH_BASE = `${TRADE_ORIGIN}/trade2/search/poe2`;

/**
 * The POST endpoint the console snippet calls. Must run from a page on
 * pathofexile.com: the API sends no CORS headers, so no other origin can
 * reach it.
 */
export function tradeApiUrl(league) {
  return `${TRADE_API_BASE}/${encodeURIComponent(league)}`;
}

/** The human-facing search page a finished search id is appended to. */
export function tradeSearchUrl(league) {
  return `${TRADE_SEARCH_BASE}/${encodeURIComponent(league)}`;
}

/**
 * How the trade site names each stat group type. A group is one entry of
 * `query.stats`; `and` means every stat must match, `count` means at least N of
 * them must, and `weight` means each stat's value is multiplied by its weight
 * and the total must fall in the group's range.
 */
const STAT_GROUP_LABELS = { and: 'Stat Filters', count: 'Count', weight: 'Weighted Sum' };

const STAT_GROUP_HELP = {
  and: 'Every listed stat must match.',
  count: 'Matches when at least the given number of the listed stats match.',
  weight: "Each stat's value is multiplied by its weight; the total must fall in the range.",
};

export function statGroupLabel(type) {
  return STAT_GROUP_LABELS[type] || type || 'Stat Filters';
}

export function statGroupHelp(type) {
  return STAT_GROUP_HELP[type] || '';
}

/** `count` and `weight` carry a range on the group itself; `and` does not. */
export function statGroupHasBounds(type) {
  return type === 'count' || type === 'weight';
}

/**
 * A payload's `query.stats` groups, in payload order, each with its type, its
 * own bounds, its `disabled` flag and its filters.
 *
 * Both levels carry a `disabled` flag: on a group it switches the whole group
 * off, on a filter it switches just that stat off. Either way the entry is kept
 * in the payload — it is saved but not applied — which is how the trade site
 * renders it. A filter is only truly in play when neither it nor its group is
 * disabled.
 *
 * min/max are kept as null rather than dropped so 0 survives: a filter with
 * `min: 0` is a real bound, not an absent one.
 */
export function extractStatGroups(payload) {
  const groups = (payload && payload.query && payload.query.stats) || [];

  return groups.map((group, groupIndex) => {
    const value = (group && group.value) || {};
    const filters = [];

    ((group && group.filters) || []).forEach((filter, filterIndex) => {
      if (!filter || !filter.id) return;
      const filterValue = filter.value || {};
      filters.push({
        id: filter.id,
        groupIndex,
        filterIndex,
        min: filterValue.min != null ? filterValue.min : null,
        max: filterValue.max != null ? filterValue.max : null,
        disabled: !!filter.disabled,
      });
    });

    return {
      groupIndex,
      type: (group && group.type) || 'and',
      min: value.min != null ? value.min : null,
      max: value.max != null ? value.max : null,
      disabled: !!group.disabled,
      filters,
    };
  });
}

/** Every stat filter in a payload, flattened across its groups, in order. */
export function extractStatFilters(payload) {
  return extractStatGroups(payload).flatMap((group) => group.filters);
}

/**
 * An editable numeric field parsed to a number. "" (or anything that isn't a
 * finite number) means "not set" rather than 0, which is why the stored value
 * is null instead of being dropped.
 *
 * Thousands separators are stripped first: the grouped boxes show "1,000" at
 * rest, so someone editing one has every reason to type it back that way.
 */
export function parseNumberField(text) {
  const trimmed = String(text == null ? '' : text)
    .replace(/,/g, '')
    .trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** Bounds are edited as text, so "" means "no bound" rather than 0. */
export function parseStatBound(text) {
  return parseNumberField(text);
}

function filterAt(payload, path) {
  const group = ((payload.query || {}).stats || [])[path.groupIndex];
  return group && Array.isArray(group.filters) ? group.filters[path.filterIndex] : null;
}

function clonePayload(payload) {
  return JSON.parse(JSON.stringify(payload));
}

/**
 * Writes a bounds patch onto `target`, keeping the untouched side. A cleared
 * range is dropped rather than written as `{}`, matching how the reference
 * payloads store the equivalent states.
 */
function applyBounds(target, patch) {
  const current = target.value || {};
  const min = 'min' in patch ? patch.min : current.min != null ? current.min : null;
  const max = 'max' in patch ? patch.max : current.max != null ? current.max : null;

  delete target.value;
  if (min != null || max != null) {
    const value = {};
    if (min != null) value.min = min;
    if (max != null) value.max = max;
    target.value = value;
  }
}

/**
 * A new payload with one stat filter's bounds and/or `disabled` flag changed.
 * Everything else is copied through untouched, so a hand-written payload keeps
 * its original key order and any keys this code doesn't know about.
 */
export function updateStatFilter(payload, path, patch) {
  const next = clonePayload(payload);
  const filter = filterAt(next, path);
  if (!filter) return payload;

  if ('min' in patch || 'max' in patch) applyBounds(filter, patch);

  if ('disabled' in patch) {
    if (patch.disabled) filter.disabled = true;
    else delete filter.disabled;
  }

  return next;
}

/**
 * A new payload with a group's own bounds — the range the `count` or `weight`
 * total has to fall in — and/or its `disabled` flag changed.
 */
export function updateStatGroup(payload, groupIndex, patch) {
  const next = clonePayload(payload);
  const group = ((next.query || {}).stats || [])[groupIndex];
  if (!group) return payload;

  if ('min' in patch || 'max' in patch) applyBounds(group, patch);

  if ('disabled' in patch) {
    if (patch.disabled) group.disabled = true;
    else delete group.disabled;
  }

  return next;
}

/** A new payload with one stat filter removed from its group. */
export function removeStatFilter(payload, path) {
  const next = clonePayload(payload);
  const group = ((next.query || {}).stats || [])[path.groupIndex];
  if (!group || !Array.isArray(group.filters)) return payload;
  if (path.filterIndex < 0 || path.filterIndex >= group.filters.length) return payload;

  group.filters.splice(path.filterIndex, 1);
  return next;
}

/** A new payload with one stat group removed from `query.stats`. */
export function removeStatGroup(payload, groupIndex) {
  const next = clonePayload(payload);
  const stats = (next.query || {}).stats;
  if (!Array.isArray(stats) || groupIndex < 0 || groupIndex >= stats.length) return payload;

  stats.splice(groupIndex, 1);
  return next;
}

/**
 * Row sub-line, e.g. "4 stat filters · 3 groups · 1 group off · any". Counts
 * only the filters actually in play — a filter inside a switched-off group
 * doesn't count, whether or not it is disabled itself.
 */
export function summarizeTradeConfig(config) {
  const payload = (config && config.payload) || {};
  const groups = extractStatGroups(payload);

  const offGroups = groups.filter((g) => g.disabled).length;
  const inOffGroups = groups.filter((g) => g.disabled).reduce((n, g) => n + g.filters.length, 0);
  const offFilters = groups
    .filter((g) => !g.disabled)
    .reduce((n, g) => n + g.filters.filter((f) => f.disabled).length, 0);

  const total = groups.reduce((n, g) => n + g.filters.length, 0);
  const applied = total - inOffGroups - offFilters;
  const status = (payload.query && payload.query.status && payload.query.status.option) || 'any';

  return [
    `${applied} stat filter${applied === 1 ? '' : 's'}`,
    groups.length > 1 ? `${groups.length} groups` : null,
    offGroups > 0 ? `${offGroups} group${offGroups === 1 ? '' : 's'} off` : null,
    offFilters > 0 ? `${offFilters} disabled` : null,
    status,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Splits the saved configs into the ones you have made or changed and the ones
 * still identical to a bundled payload (`bundledPayloads` is the file as a
 * name → payload map).
 *
 * Nothing is flagged in storage: a config counts as bundled only while it still
 * matches the file it was seeded from, so editing one — a bound, a group, the
 * JSON — moves it under your own configs without a migration, including for
 * configs seeded before this split existed. Comparing the name alone would keep
 * an edited copy looking bundled.
 */
export function splitBundledConfigs(configs, bundledPayloads) {
  const own = [];
  const bundled = [];

  for (const config of configs || []) {
    const entry = bundledPayloads ? bundledPayloads[config.name] : null;
    const sourcePayload = entry && entry.payload ? entry.payload : entry;
    const sourceGroup = entry && entry.group ? normalizeTradeGroup(entry.group) : null;
    const payloadMatches =
      sourcePayload && JSON.stringify(sourcePayload) === JSON.stringify(config.payload);
    const groupMatches = !sourceGroup || normalizeTradeGroup(config.group) === sourceGroup;
    const untouched = Boolean(payloadMatches && groupMatches);
    (untouched ? bundled : own).push(config);
  }

  return { own, bundled };
}

/**
 * Shown when the stat table can't be reached or doesn't know an id. The raw id
 * is more useful than an invented label — it's what you'd search for.
 */
export function statFilterFallbackText(id) {
  return String(id || '');
}

/**
 * The snippet the user pastes into the DevTools console on pathofexile.com.
 *
 * The tab is opened before the fetch on purpose: window.open called from
 * inside the promise callbacks is outside the user gesture and gets popup
 * blocked. Blocking it anyway only costs a log line, not the search.
 */
export function buildTradeSearchSnippet({ payload, league }) {
  const url = tradeSearchUrl(league);
  const api = tradeApiUrl(league);
  const body = JSON.stringify(payload);

  return [
    '(() => {',
    `  const url = ${JSON.stringify(url)};`,
    `  const api = ${JSON.stringify(api)};`,
    `  const payload = ${body};`,
    "  const w = window.open('', '_blank');",
    '  fetch(api, {',
    "    method: 'POST',",
    "    headers: { 'Content-Type': 'application/json' },",
    '    body: JSON.stringify(payload)',
    '  })',
    '    .then(r => r.json())',
    '    .then(d => {',
    "      const results = url + '/' + d.id;",
    "      console.log('Trade search:', d.total, 'results —', results);",
    '      if (w) w.location = results;',
    "      else console.log('Popup blocked — open manually:', results);",
    '    })',
    '    .catch(e => {',
    '      if (w) w.close();',
    "      console.error('Trade search failed:', e);",
    '    });',
    '})();',
  ].join('\n');
}

/**
 * Validates a pasted payload. Throws rather than returning an error string —
 * the caller renders one message, so the page can show it in one place.
 */
export function parseTradePayloadJson(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new Error('Paste a payload first.');

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    throw new Error(`Not valid JSON — ${e.message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Payload must be a JSON object.');
  }
  if (!parsed.query || typeof parsed.query !== 'object') {
    throw new Error('Payload needs a "query" object.');
  }
  return parsed;
}

/**
 * The Trade Maker's library of named stat groups, fetched by that tab. Same
 * shape as the payload file, so `parseBundledPayloads` reads it too — kept in
 * `public/` like its sibling so either JSON can be edited without touching code.
 * `GROUP_STATS_FILE` is the plain name the Maker's export downloads, so the file
 * can be dropped straight back into `public/poe/`. `PAYLOADS_FILE` is the same
 * deal for `poe2-payloads.json`, the file the Trade tab seeds from and exports
 * back out.
 */
export const GROUP_STATS_FILE = 'poe2-group-stats.json';
export const PAYLOADS_FILE = 'poe2-payloads.json';
export const ENCHANT_NOTABLES_FILE = 'poe2-enchant-notables.json';
export const SOCKETS_FILE = 'poe2-sockets.json';

export const GROUP_STATS_URL = `/poe/${GROUP_STATS_FILE}`;
export const PAYLOADS_URL = `/poe/${PAYLOADS_FILE}`;
export const ENCHANT_NOTABLES_URL = `/poe/${ENCHANT_NOTABLES_FILE}`;
export const SOCKETS_URL = `/poe/${SOCKETS_FILE}`;

/**
 * The browser extension that runs a snippet from the Snippet dialog instead of
 * the user pasting it into DevTools. It ships as loose files under `public/`, so
 * the System tab's download zips exactly what is on disk — keep this list in
 * step with that folder.
 */
export const EXTENSION_DIR = '/poe/extension';
export const EXTENSION_FOLDER = 'tedstools-poe-runner';
export const EXTENSION_FILES = [
  'manifest.json',
  'content.js',
  'background.js',
  'trade-hook.js',
  'trade-bridge.js',
  'popup.html',
  'popup.css',
  'popup.js',
];

/**
 * The bundled payload file (public/poe/poe2-payloads.json) is a plain map of
 * name → trade POST body, so each entry seeds as a config without reshaping.
 * Throws on the first bad entry rather than returning a partial list, matching
 * `parseTradePayloadJson`; the seed treats a throw as a failed load and leaves
 * its flag unset so a later load retries. The group-stats file the Trade Maker
 * reads has the same shape and is validated with this same function.
 */
export function parseBundledPayloads(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected a map of name → payload.');
  }

  const entries = Object.entries(data);
  if (entries.length === 0) throw new Error('The payload file is empty.');

  return entries.map(([name, payload]) => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error(`"${name}" is not a payload object.`);
    }
    if (!payload.query || typeof payload.query !== 'object') {
      throw new Error(`"${name}" has no "query" object.`);
    }
    return { name, payload };
  });
}

/**
 * Reads `poe2-payloads.json`, accepting both the grouped shape
 * (`{ [group]: { [name]: payload } }`) and the legacy flat shape
 * (`{ [name]: payload }`, assigned to `DEFAULT_TRADE_GROUP`).
 */
export function parseBundledTradePayloads(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected a map of group → configs.');
  }

  const entries = Object.entries(data);
  if (entries.length === 0) throw new Error('The payload file is empty.');

  const out = [];
  for (const [key, value] of entries) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`"${key}" is not a valid object.`);
    }
    if (value.query && typeof value.query === 'object') {
      out.push({ name: key, group: DEFAULT_TRADE_GROUP, payload: value });
      continue;
    }
    const group = normalizeTradeGroup(key);
    for (const [name, payload] of Object.entries(value)) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error(`"${name}" is not a payload object.`);
      }
      if (!payload.query || typeof payload.query !== 'object') {
        throw new Error(`"${name}" has no "query" object.`);
      }
      out.push({ name, group, payload });
    }
  }

  if (out.length === 0) throw new Error('The payload file is empty.');
  return out;
}

/**
 * Returns a copy of a payload with every stat group and every filter inside it
 * marked `disabled: true`, so Addition groups start turned off until enabled
 * in Result.
 */
export function disableStatGroups(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  const next = clonePayload(payload);
  const stats = next.query && next.query.stats;
  if (!Array.isArray(stats)) return next;

  for (const group of stats) {
    if (!group || typeof group !== 'object') continue;
    group.disabled = true;
    if (Array.isArray(group.filters)) {
      for (const filter of group.filters) {
        if (filter && typeof filter === 'object') filter.disabled = true;
      }
    }
  }
  return next;
}

/**
 * Merges several bundled entries into one search payload. `entries` is
 * `[{ name, payload }]` in merge order: the first is the base, and every later
 * one contributes its `query.stats` groups plus any query filter section the
 * base doesn't define (see `mergeQueryFilterSections`). `status`, `sort` and
 * `name` stay the base's — they describe the search rather than a selected
 * group. Each group's own `disabled` flag is copied as-is: a merge never turns
 * a group or filter on or off.
 *
 * Returns null when nothing usable is selected, so the caller can tell an empty
 * selection from a real payload.
 */
export function mergeTradePayloads(entries) {
  const list = (entries || []).filter((e) => e && e.payload && typeof e.payload === 'object');
  if (list.length === 0) return null;

  const [base, ...rest] = list;
  const merged = clonePayload(base.payload);
  const query = merged.query || (merged.query = {});
  if (!Array.isArray(query.stats)) query.stats = [];

  for (const entry of rest) {
    const other = entry.payload.query || {};

    for (const group of Array.isArray(other.stats) ? other.stats : []) {
      if (group && typeof group === 'object') query.stats.push(clonePayload(group));
    }

    mergeQueryFilterSections(query, other.filters);
  }

  return merged;
}

/**
 * Combines stat filters from every selected enchant-notable group into a single
 * `count` stat group, deduplicating by stat id (a notable can appear in more
 * than one category).
 */
export function mergeEnchantNotables(entries, { min = 1, max = null } = {}) {
  const list = (entries || []).filter((e) => e && e.payload && typeof e.payload === 'object');
  if (list.length === 0) return null;

  const seen = new Set();
  const filters = [];

  for (const entry of list) {
    const groups = (entry.payload.query && entry.payload.query.stats) || [];
    for (const group of groups) {
      if (!group || group.disabled) continue;
      for (const filter of Array.isArray(group.filters) ? group.filters : []) {
        if (!filter || !filter.id || filter.disabled || seen.has(filter.id)) continue;
        seen.add(filter.id);
        filters.push(clonePayload(filter));
      }
    }
  }

  if (filters.length === 0) return null;

  const base = list[0].payload;
  const group = { type: 'count', filters };
  applyBounds(group, { min, max });

  return {
    query: {
      status:
        base.query && base.query.status ? clonePayload(base.query.status) : { option: 'securable' },
      stats: [group],
    },
    sort: base.sort ? clonePayload(base.sort) : { price: 'asc' },
  };
}

export const SKILL_GEM_LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
export const SKILL_GEM_QUALITIES = [20, 23];
export const SKILL_GEM_SOCKETS = [1, 2, 3, 4, 5];

// Required character level per uncut skill gem level in POE2. A +1 corrupted
// gem keeps its base level's requirement while its gem_level increases by 1.
export const SKILL_GEM_REQ_LEVELS = {
  1: 1,
  2: 3,
  3: 6,
  4: 10,
  5: 14,
  6: 18,
  7: 22,
  8: 26,
  9: 31,
  10: 36,
  11: 41,
  12: 46,
  13: 52,
  14: 58,
  15: 64,
  16: 66,
  17: 72,
  18: 78,
  19: 84,
  20: 90,
};

/**
 * Builds a POE2 Skill Gem trade payload from the selected quality, socket
 * count, exact gem level (`min === max`), and optional corrupted `+1` level.
 * Returns null when nothing is selected.
 */
export function buildSkillGemPayload({
  level = null,
  quality = null,
  sockets = null,
  plusOne = false,
} = {}) {
  if (level == null && quality == null && sockets == null && !plusOne) return null;

  const typeFilters = {
    category: { option: 'gem.activegem' },
  };
  if (quality != null) typeFilters.quality = { min: quality };

  const miscFilters = {};
  if (level != null) {
    const targetLevel = plusOne ? level + 1 : level;
    miscFilters.gem_level = { min: targetLevel, max: targetLevel };
  }
  if (sockets != null) miscFilters.gem_sockets = { min: sockets };
  if (plusOne) miscFilters.corrupted = { option: 'true' };

  const filters = {
    type_filters: { filters: typeFilters },
  };
  if (plusOne && level != null && level < 20 && SKILL_GEM_REQ_LEVELS[level] != null) {
    filters.req_filters = { filters: { lvl: { max: SKILL_GEM_REQ_LEVELS[level] } } };
  }
  if (Object.keys(miscFilters).length > 0) {
    filters.misc_filters = { filters: miscFilters };
  }

  return {
    query: {
      status: { option: 'securable' },
      filters,
      stats: [{ type: 'and', filters: [] }],
    },
    sort: { price: 'asc' },
  };
}

export function formatSkillGemLabel({
  level = null,
  quality = null,
  sockets = null,
  plusOne = false,
} = {}) {
  const parts = [];
  if (level != null) parts.push(plusOne ? `Lv ${level}+1 (${level + 1})` : `Lv ${level}`);
  else if (plusOne) parts.push('+1 Level');
  if (quality != null) parts.push(`Q${quality}`);
  if (sockets != null) parts.push(`${sockets}S`);
  return parts.join(' · ');
}

export function parseBundledSockets(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected a map of group → socket items.');
  }

  const entries = Object.entries(data);
  if (entries.length === 0) throw new Error('The sockets file is empty.');

  return entries.map(([group, list]) => {
    if (!Array.isArray(list)) {
      throw new Error(`"${group}" must be a list of socket items.`);
    }
    const items = list.map((item, i) => {
      if (!item || typeof item !== 'object' || typeof item.name !== 'string' || !item.name) {
        throw new Error(`"${group}" item ${i + 1} has no name.`);
      }
      if (!Array.isArray(item.slots) || item.slots.length === 0) {
        throw new Error(`"${item.name}" has no slots.`);
      }
      const slots = item.slots.map((slot, sIdx) => {
        if (
          !slot ||
          typeof slot !== 'object' ||
          !Array.isArray(slot.filters) ||
          slot.filters.length === 0
        ) {
          throw new Error(`"${item.name}" slot ${sIdx + 1} has no filters.`);
        }
        return {
          key: `${item.name}::${sIdx}`,
          itemName: item.name,
          group,
          slot: typeof slot.slot === 'string' ? slot.slot : '',
          category: typeof slot.category === 'string' && slot.category ? slot.category : null,
          text: typeof slot.text === 'string' ? slot.text : '',
          filters: slot.filters
            .filter((f) => f && typeof f.id === 'string' && f.id)
            .map((f) => {
              const clean = { id: f.id };
              if (typeof f.min === 'number' && Number.isFinite(f.min)) clean.min = f.min;
              if (typeof f.max === 'number' && Number.isFinite(f.max)) clean.max = f.max;
              return clean;
            }),
        };
      });
      return { name: item.name, group, slots };
    });
    return { group, items };
  });
}

export function buildSocketsExport(groups) {
  const out = {};
  for (const entry of groups || []) {
    if (!entry || !entry.group || !Array.isArray(entry.items)) continue;
    out[entry.group] = entry.items.map((item) => ({
      name: item.name,
      slots: (item.slots || []).map((s) => ({
        slot: s.slot,
        category: s.category || null,
        text: s.text,
        filters: s.filters,
      })),
    }));
  }
  return out;
}

export function resolveSocketCategory(selectedSlots) {
  const list = (selectedSlots || []).filter(Boolean);
  if (list.length === 0) return null;
  const first = list[0].category || null;
  if (!first) return null;
  return list.every((s) => s.category === first) ? first : null;
}

function toTradeFilter(f, includeValues) {
  const out = { id: f.id };
  if (includeValues && (f.min != null || f.max != null)) {
    const value = {};
    if (f.min != null) value.min = f.min;
    if (f.max != null) value.max = f.max;
    out.value = value;
  }
  return out;
}

export function buildSocketPayload(
  selectedSlots,
  { min = 1, max = null, category = 'auto', includeValues = true } = {}
) {
  const list = (selectedSlots || []).filter(
    (s) => s && Array.isArray(s.filters) && s.filters.length > 0
  );
  if (list.length === 0) return null;

  let statGroup;
  if (list.length === 1) {
    statGroup = {
      type: 'and',
      filters: list[0].filters.map((f) => toTradeFilter(f, includeValues)),
    };
  } else {
    // When multiple slots share a stat id (e.g. two tiers of the same rune), keep
    // the wider bound so both selected tiers match.
    const merged = new Map();
    for (const slot of list) {
      for (const f of slot.filters) {
        const prev = merged.get(f.id);
        if (!prev) {
          merged.set(f.id, { ...f });
        } else {
          if (prev.min != null && f.min != null) prev.min = Math.min(prev.min, f.min);
          else delete prev.min;
          if (prev.max != null && f.max != null) prev.max = Math.max(prev.max, f.max);
          else delete prev.max;
        }
      }
    }
    const filters = [...merged.values()].map((f) => toTradeFilter(f, includeValues));
    if (filters.length === 0) return null;
    statGroup = { type: 'count', filters };
    applyBounds(statGroup, { min, max });
  }

  const resolvedCategory =
    category === 'auto'
      ? resolveSocketCategory(list)
      : category && category !== 'any'
        ? category
        : null;

  const query = {
    status: { option: 'securable' },
    stats: [statGroup],
  };
  if (resolvedCategory) {
    query.filters = {
      type_filters: {
        filters: {
          category: { option: resolvedCategory },
        },
      },
    };
  }

  return {
    query,
    sort: { price: 'asc' },
  };
}

export function formatSocketLabel(selectedSlots) {
  const labels = (selectedSlots || [])
    .filter(Boolean)
    .map((s) => (s.slot ? `${s.itemName} (${s.slot})` : s.itemName));
  if (labels.length <= 2) return labels.join(' + ');
  return `${labels.slice(0, 2).join(' + ')} +${labels.length - 2} more`;
}

/**
 * Adds `incoming`'s query filter sections (type_filters, weapon_filters, …) to
 * `target`. A section the target doesn't have is copied whole; otherwise only
 * the keys it is missing are added, so the base wins a conflicting one.
 */
function mergeQueryFilterSections(target, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return;

  for (const [section, body] of Object.entries(incoming)) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) continue;

    const own = (target.filters || {})[section];
    if (!own || typeof own !== 'object' || Array.isArray(own)) {
      target.filters = { ...(target.filters || {}), [section]: clonePayload(body) };
      continue;
    }

    const kept = own.filters && typeof own.filters === 'object' ? own.filters : {};
    const extra = body.filters && typeof body.filters === 'object' ? body.filters : {};
    for (const [key, value] of Object.entries(extra)) {
      if (!(key in kept)) kept[key] = clonePayload(value);
    }
    own.filters = kept;
  }
}

/**
 * A copy of `payload` narrowed to one of its `query.stats` groups, which is how
 * the Maker imports a single group out of a pasted payload. The rest of the
 * query — filters, name, status — and the sort are kept: the pasted payload is
 * the search that group came from, and only the group had to be chosen. Returns
 * the payload unchanged when it has no group at that index.
 */
export function pickStatGroup(payload, groupIndex) {
  const next = clonePayload(payload);
  const stats = (next.query || {}).stats;
  const group = Array.isArray(stats) ? stats[groupIndex] : null;
  if (!group) return payload;

  next.query.stats = [group];
  return next;
}

/**
 * A list of named payloads as the bundled files' shape: a name → payload map,
 * in the order given. Both tabs' exports write this — the Trade tab's configs
 * and the Maker's groups — so a download can replace the file that tab reads
 * (`poe2-payloads.json`, `poe2-group-stats.json`) as it stands.
 *
 * A name already in the map is overwritten by the later entry; the Maker
 * refuses a duplicate on import for that reason, and trade configs can share a
 * name only if the user typed a duplicate by hand.
 */
export function buildPayloadMap(entries) {
  const out = {};
  for (const entry of entries || []) {
    if (entry && entry.name && entry.payload) out[entry.name] = entry.payload;
  }
  return out;
}

/**
 * Groups trade configs by `TRADE_GROUPS` into `{ [group]: { [name]: payload } }`
 * so `Export .json` writes the same shape `public/poe/poe2-payloads.json` uses.
 */
export function buildTradePayloadMap(entries) {
  const buckets = Object.fromEntries(TRADE_GROUPS.map((g) => [g, {}]));
  for (const entry of entries || []) {
    if (!entry || !entry.name || !entry.payload) continue;
    const group = normalizeTradeGroup(entry.group);
    buckets[group][entry.name] = entry.payload;
  }
  const out = {};
  for (const group of TRADE_GROUPS) {
    if (Object.keys(buckets[group]).length > 0) out[group] = buckets[group];
  }
  return out;
}

/**
 * Backup format for the POE Tools data, written by the System tab. The `scope`
 * and `version` markers let an import refuse a file it doesn't understand
 * instead of half-applying it. Version 2 added the Trade Maker's saved groups,
 * version 3 the Exchange cost list, its Duo groups and their rates, version 4
 * the Triple groups, version 5 the `group` field on each Exchange cost, version
 * 6 the A/B split of each rate (a rate is now a `{ a, b }` pair rather than a
 * single number), version 7 the Duo card's traded amount in place of the single
 * `base` it used to invest, and version 8 that card's two rounds: their own
 * rates, and one spent amount rather than two; an older file still imports, it
 * just has none of what was added after it was written.
 */
export const POE_EXPORT_VERSION = 11;

export function buildPoeExport({
  tradeConfigs,
  poeLeague,
  makerGroups,
  exchangeCosts,
  duoGroups,
  tripleGroups,
  socketFavorites,
  waystoneRatings,
  exportedAt,
}) {
  return {
    app: 'teds-poe',
    scope: 'poe',
    version: POE_EXPORT_VERSION,
    exportedAt: exportedAt || new Date().toISOString(),
    poeLeague: poeLeague || DEFAULT_LEAGUE,
    tradeConfigs: (tradeConfigs || []).map((c) => ({
      id: c.id,
      name: c.name,
      group: normalizeTradeGroup(c.group),
      date: c.date,
      payload: c.payload,
    })),
    makerGroups: (makerGroups || []).map((g) => ({
      id: g.id,
      name: g.name,
      ...(g.group && MAKER_CATEGORIES.includes(g.group) ? { group: g.group } : {}),
      date: g.date,
      payload: g.payload,
    })),
    exchangeCosts: (exchangeCosts || []).map((c) => ({
      id: c.id,
      name: c.name,
      group: c.group || 'Other',
      cost: c.cost,
    })),
    duoGroups: (duoGroups || []).map((g) => ({
      id: g.id,
      aName: g.aName,
      bName: g.bName,
      rateAtoB: normalizeRatePair(g.rateAtoB),
      rateBtoA: normalizeRatePair(g.rateBtoA),
      totalA: parseNumberField(g.totalA),
    })),
    tripleGroups: (tripleGroups || []).map((g) => ({
      id: g.id,
      aName: g.aName,
      bName: g.bName,
      cName: g.cName,
      rateAtoB: normalizeRatePair(g.rateAtoB),
      rateBtoC: normalizeRatePair(g.rateBtoC),
      rateCtoA: normalizeRatePair(g.rateCtoA),
      base: g.base,
    })),
    socketFavorites: [
      ...new Set(
        (Array.isArray(socketFavorites) ? socketFavorites : []).filter(
          (n) => typeof n === 'string' && n
        )
      ),
    ],
    waystoneRatings:
      waystoneRatings && typeof waystoneRatings === 'object' && !Array.isArray(waystoneRatings)
        ? Object.fromEntries(
            Object.entries(waystoneRatings)
              .filter(([k, v]) => typeof k === 'string' && k && Number.isFinite(Number(v)))
              .map(([k, v]) => [k, Math.max(0, Math.min(5, Math.round(Number(v))))])
          )
        : {},
  };
}

/** "3 configs · 2 Addition groups · 3 items · Runes of Aldur" — what an import brings in. */
export function summarizePoeData({
  tradeConfigs,
  poeLeague,
  makerGroups,
  exchangeCosts,
  duoGroups,
  tripleGroups,
  socketFavorites,
}) {
  const count = (tradeConfigs || []).length;
  const groups = (makerGroups || []).length;
  const costs = (exchangeCosts || []).length;
  const duo = (duoGroups || []).length;
  const triple = (tripleGroups || []).length;
  const favs = (socketFavorites || []).length;

  return [
    `${count} config${count === 1 ? '' : 's'}`,
    groups > 0 ? `${groups} Addition group${groups === 1 ? '' : 's'}` : null,
    costs > 0 ? `${costs} item${costs === 1 ? '' : 's'}` : null,
    duo > 0 ? `${duo} Duo group${duo === 1 ? '' : 's'}` : null,
    triple > 0 ? `${triple} Triple group${triple === 1 ? '' : 's'}` : null,
    favs > 0 ? `${favs} socket favorite${favs === 1 ? '' : 's'}` : null,
    poeLeague || DEFAULT_LEAGUE,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Validates an export before anything is written. Throws rather than returning
 * an error string — the caller shows one message, matching
 * `parseTradePayloadJson`.
 *
 * Ids and dates are passed through as given (possibly missing); the data layer
 * fills those in, since id generation belongs with the rest of the storage.
 *
 * `makerGroups`, `exchangeCosts` and `duoGroups` are `null` rather than `[]`
 * when the file predates them, so the caller can tell "this export has none of
 * these" from "it has none saved" and leave the stored ones alone in the first
 * case.
 */
export function parsePoeImport(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new Error('Paste an export first.');

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    throw new Error(`Not valid JSON — ${e.message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Expected a POE Tools export object.');
  }
  if (parsed.scope !== 'poe') {
    throw new Error('Not a POE Tools export — expected "scope": "poe".');
  }
  if (!Array.isArray(parsed.tradeConfigs)) {
    throw new Error('Export has no "tradeConfigs" list.');
  }
  if (parsed.version > POE_EXPORT_VERSION) {
    throw new Error(
      `Export is version ${parsed.version}; this build understands up to ${POE_EXPORT_VERSION}.`
    );
  }

  const tradeConfigs = parsed.tradeConfigs.map((config, i) => {
    const at = `Config ${i + 1}`;
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error(`${at} is not an object.`);
    }
    if (!config.name || typeof config.name !== 'string') {
      throw new Error(`${at} has no name.`);
    }
    if (!config.payload || typeof config.payload !== 'object' || Array.isArray(config.payload)) {
      throw new Error(`${at} ("${config.name}") has no payload object.`);
    }
    return {
      id: typeof config.id === 'string' && config.id ? config.id : null,
      name: config.name,
      group: normalizeTradeGroup(config.group),
      date: typeof config.date === 'string' ? config.date : '',
      payload: config.payload,
    };
  });

  return {
    tradeConfigs,
    makerGroups: parseImportedMakerGroups(parsed.makerGroups),
    exchangeCosts: parseImportedExchangeCosts(parsed.exchangeCosts),
    duoGroups: parseImportedCycles(parsed.duoGroups, CYCLE_SHAPES.duo),
    tripleGroups: parseImportedCycles(parsed.tripleGroups, CYCLE_SHAPES.triple),
    socketFavorites: parseImportedSocketFavorites(parsed.socketFavorites),
    waystoneRatings: parseImportedWaystoneRatings(parsed.waystoneRatings),
    poeLeague:
      typeof parsed.poeLeague === 'string' && parsed.poeLeague ? parsed.poeLeague : DEFAULT_LEAGUE,
  };
}

/** The Maker/Addition groups of an export, or null when the file doesn't carry any. */
function parseImportedMakerGroups(groups) {
  if (groups == null) return null;
  if (!Array.isArray(groups)) throw new Error('"makerGroups" must be a list.');

  return groups.map((group, i) => {
    const at = `Maker group ${i + 1}`;
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      throw new Error(`${at} is not an object.`);
    }
    if (!group.name || typeof group.name !== 'string') {
      throw new Error(`${at} has no name.`);
    }
    if (!group.payload || typeof group.payload !== 'object' || Array.isArray(group.payload)) {
      throw new Error(`${at} ("${group.name}") has no payload object.`);
    }
    return {
      id: typeof group.id === 'string' && group.id ? group.id : null,
      name: group.name,
      ...(typeof group.group === 'string' && MAKER_CATEGORIES.includes(group.group)
        ? { group: group.group }
        : {}),
      date: typeof group.date === 'string' ? group.date : '',
      payload: group.payload,
    };
  });
}

/** The Socket favorites of an export, or null when the file predates them. */
function parseImportedSocketFavorites(favorites) {
  if (favorites == null) return null;
  if (!Array.isArray(favorites)) throw new Error('"socketFavorites" must be a list.');
  return [...new Set(favorites.filter((name) => typeof name === 'string' && name))];
}

/** The Waystone star ratings of an export, or null when the file predates them. */
function parseImportedWaystoneRatings(ratings) {
  if (ratings == null) return null;
  if (typeof ratings !== 'object' || Array.isArray(ratings)) {
    throw new Error('"waystoneRatings" must be an object.');
  }
  const out = {};
  for (const [k, v] of Object.entries(ratings)) {
    if (typeof k === 'string' && k && Number.isFinite(Number(v))) {
      out[k] = Math.max(0, Math.min(5, Math.round(Number(v))));
    }
  }
  return out;
}

/**
 * A cost as stored: a number, or null for an item that has been added but not
 * priced yet. Anything else that isn't blank is a typo worth refusing.
 */
function readCost(value, at) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`${at} has no numeric cost.`);
  return n;
}

/** The Exchange cost list of an export, or null when the file doesn't carry one. */
function parseImportedExchangeCosts(entries) {
  if (entries == null) return null;
  if (!Array.isArray(entries)) throw new Error('"exchangeCosts" must be a list.');

  return entries.map((entry, i) => {
    const at = `Exchange item ${i + 1}`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`${at} is not an object.`);
    }
    if (!entry.name || typeof entry.name !== 'string') {
      throw new Error(`${at} has no name.`);
    }

    return {
      id: typeof entry.id === 'string' && entry.id ? entry.id : null,
      name: entry.name,
      group: normalizeExchangeGroup(entry.group),
      cost: readCost(entry.cost, `${at} ("${entry.name}")`),
    };
  });
}

/* ---------------------------------------------------------------------------
 * Exchange
 *
 * The cost list is a set of items, each priced in one unnamed common unit —
 * only the ratios between them matter. The Duo tab picks two of those items,
 * takes a market rate for each direction, and reports what a full A → B → A
 * cycle leaves you with beside the rate the listed costs imply.
 * ------------------------------------------------------------------------ */

export const EXCHANGE_COST_FILE = 'poe2-exchange-cost.json';
export const EXCHANGE_COST_URL = `/poe/${EXCHANGE_COST_FILE}`;

/**
 * The buckets the Exchange Cost tab splits its list into — one per tab the
 * in-game Currency Exchange shows. A cost row names the one it belongs to;
 * anything missing or unrecognised (an older saved row, a hand-edited file)
 * falls into "Other", which stays last as the catch-all rather than being a
 * game tab of its own. A fresh seed never writes "Other"; it only holds rows
 * that predate the split or were added by hand.
 */
export const EXCHANGE_GROUPS = [
  'Currency',
  'Essences',
  'Delirium',
  'Breach',
  'Abyss',
  "Atziri's Temple",
  'Fragments',
  'Runes',
  'Ritual',
  'Soul Cores',
  'Idols',
  'Uncut Gems',
  'Expedition',
  'Gems',
  'Other',
];

/**
 * Group names saved under an earlier split, mapped to where those items live
 * now. Only "Fragment" ever shipped (singular, holding Simulacrum, Raven's
 * Reflection and Breachlord Sac), so a browser seeded before the split keeps
 * its rows in the right tab instead of dropping them into "Other".
 */
const EXCHANGE_GROUP_ALIASES = { Fragment: 'Fragments' };

/** The group a row belongs to, with unknown/legacy values folded into "Other". */
export function normalizeExchangeGroup(group) {
  const name = EXCHANGE_GROUP_ALIASES[group] || group;
  return EXCHANGE_GROUPS.includes(name) ? name : 'Other';
}

/**
 * The cost list split into the group sidebar the Exchange Cost tab and the item
 * picker both draw: one bucket per group that has rows, in `EXCHANGE_GROUPS`
 * order, each with its items and their count.
 *
 * Empty groups are dropped — a category with nothing in it has nothing to show,
 * so listing it would only cost a click. Both callers want that, and keeping it
 * here rather than in the component is what stops the two lists drifting apart.
 */
export function exchangeGroupBuckets(entries) {
  const rows = entries || [];
  return EXCHANGE_GROUPS.map((name) => {
    const items = rows.filter((entry) => entry && normalizeExchangeGroup(entry.group) === name);
    return { name, items, count: items.length };
  }).filter((bucket) => bucket.count > 0);
}

/**
 * What a cycle group is made of, per tab. `itemFields` are the items the chain
 * visits in order, `rateFields` the rate between each pair — one fewer rate than
 * items, since the last leg closes back on the first item — and `amountFields`
 * the amounts the card is told to work with. `collection` is where the rows live
 * in the stored data, and `chain` is how the tab reads.
 *
 * The importer, the data layer and the cards all read this one table, so the two
 * tabs can't drift apart: adding a fourth item to a cycle means adding a field
 * here, not chasing the shape through three files.
 *
 * The Duo card chains two trades rather than walking a list, so it carries the
 * amount the first one spends (`totalA`) — the second spends what the first
 * bought — rather than the one `base` the Triple card invests.
 */
export const CYCLE_SHAPES = {
  duo: {
    collection: 'duoGroups',
    itemFields: ['aName', 'bName'],
    rateFields: ['rateAtoB', 'rateBtoA'],
    amountFields: ['totalA'],
    chain: 'A → B → A',
  },
  triple: {
    collection: 'tripleGroups',
    itemFields: ['aName', 'bName', 'cName'],
    rateFields: ['rateAtoB', 'rateBtoC', 'rateCtoA'],
    amountFields: ['base'],
    chain: 'A → B → C → A',
  },
};

/**
 * A cycle's rate field holds the rate as a ratio of two numbers rather than a
 * single figure, so it can be typed the way a market rate reads — "2 : 1" for
 * two of one item per one of the other. The rate a leg multiplies by is the
 * quotient `a / b` (see `rateFromPair`).
 *
 * `normalizeRatePair` folds whatever a rate field holds back into that shape. A
 * legacy single number — rates saved before the split — becomes `{ a: value,
 * b: 1 }` so its meaning survives untouched, and a pair is read box-by-box
 * through `parseNumberField`, so a blank box is `null` rather than 0.
 */
export function normalizeRatePair(value) {
  if (typeof value === 'number') return { a: Number.isFinite(value) ? value : null, b: 1 };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { a: null, b: null };
  return { a: parseNumberField(value.a), b: parseNumberField(value.b) };
}

/** The rate a ratio stands for — `a / b` — or null until both boxes are set. */
export function rateFromPair(pair) {
  const { a, b } = normalizeRatePair(pair);
  if (a == null || b == null || b === 0) return null;
  return a / b;
}

/**
 * A rate as the card's two boxes: the count of the item beside each box. Stored
 * the way every other rate is — `{ a, b }` with `a` the amount bought and `b`
 * the amount paid, which is what makes `rateFromPair` read `a / b` as the rate
 * out of the item you give — so this is the one place that ordering is swapped,
 * and nothing else has to know it.
 *
 * The Duo card reads it for whichever round the pair belongs to: `rateAtoB` is
 * the first round's rate, `rateBtoA` the second's. Neither is derived from the
 * other — the two trades have their own rates.
 */
export function pairFromRateCell(pair) {
  const { a, b } = normalizeRatePair(pair);
  return { paid: b, bought: a };
}

/**
 * The cycle groups of an export for one tab, or null when the file doesn't
 * carry any — the caller reads null as "this backup predates them" and leaves
 * the stored groups alone. Throws on the first bad row rather than returning a
 * partial list, matching `parsePoeImport`.
 */
function parseImportedCycles(groups, shape) {
  if (groups == null) return null;
  if (!Array.isArray(groups)) throw new Error(`"${shape.collection}" must be a list.`);

  return groups.map((group, i) => {
    const at = `${shape.collection} ${i + 1}`;
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      throw new Error(`${at} is not an object.`);
    }

    const parsed = { id: typeof group.id === 'string' && group.id ? group.id : null };
    for (const field of shape.itemFields) {
      if (!group[field] || typeof group[field] !== 'string') {
        throw new Error(`${at} has no ${field.slice(0, 1).toUpperCase()} item.`);
      }
      parsed[field] = group[field];
    }
    // Rates are `{ a, b }` pairs, but `normalizeRatePair` also reads a legacy
    // single number, so a backup written before version 6 still imports.
    for (const field of shape.rateFields) parsed[field] = normalizeRatePair(group[field]);
    for (const field of shape.amountFields) parsed[field] = parseNumberField(group[field]);

    return parsed;
  });
}

/**
 * The bundled cost file (public/poe/poe2-exchange-cost.json) is a map of group →
 * { item → price }, so each entry seeds with the group it belongs to. A blank
 * price is allowed and reads as "not priced yet"; anything else non-numeric
 * throws on the first bad entry rather than returning a partial list, matching
 * `parseBundledPayloads`.
 */
export function parseExchangeCosts(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected a map of group → { item → cost }.');
  }

  const groups = Object.entries(data);
  if (groups.length === 0) throw new Error('The exchange cost file is empty.');

  const entries = [];
  for (const [group, items] of groups) {
    if (!items || typeof items !== 'object' || Array.isArray(items)) continue;
    for (const [name, cost] of Object.entries(items)) {
      entries.push({
        name,
        group: normalizeExchangeGroup(group),
        cost: readCost(cost, `"${name}"`),
      });
    }
  }

  if (entries.length === 0) throw new Error('The exchange cost file is empty.');
  return entries;
}

/** The cost list in that same file's shape, so a download can replace it. */
export function buildExchangeCostMap(entries) {
  const buckets = {};
  for (const entry of entries || []) {
    if (!entry || !entry.name) continue;
    const group = normalizeExchangeGroup(entry.group);
    if (!buckets[group]) buckets[group] = {};
    buckets[group][entry.name] = parseNumberField(entry.cost);
  }

  const out = {};
  for (const group of EXCHANGE_GROUPS) {
    if (buckets[group]) out[group] = buckets[group];
  }
  return out;
}

/** The listed price of `name`, or null when the list has no such item. */
export function exchangeCost(entries, name) {
  const found = (entries || []).find((e) => e && e.name === name);
  return found ? parseNumberField(found.cost) : null;
}

/**
 * One trade round of an Exchange chain card — one of a Duo group's two rounds,
 * or one of a Triple group's three.
 *
 * `spent` is the amount the round trades away, the `rate` is the quotient off
 * its rate line — the count got over the count spent — and `price` is the
 * Exchange Cost list's price of the item being got. The round turns what was
 * spent into what it buys, and prices that at the list: a rate of "spend 5, get
 * 10" makes 30 spent buy 60, worth 60 × the price.
 *
 * Both figures are null until their inputs are set, so a half-filled round stays
 * quiet rather than printing a number it hasn't earned.
 */
export function duoRound({ spent, rate, price }) {
  const got = spent == null || rate == null ? null : spent * rate;
  const gold = got == null || price == null ? null : got * price;
  return { got, gold };
}

/**
 * The largest whole-number pair in the same ratio as a round's `got` and
 * `spent` whose spent side stays at or below `spent` — or the smallest whole-
 * number pair when `spent` is already below one unit of that ratio (e.g. 9.5
 * for 1 is 19 for 2; 42.86 for 100 at 3:7 is 42 for 98).
 *
 * Walks the ratio as a continued fraction — the convergents of a ratio are the
 * best approximations at their denominator — to find the shortest exact whole-
 * number ratio `h1 : k1`, then scales it up to `floor(|spent| / k1)` (at least
 * 1) so the suggested spend sits as close as possible to `spent` without
 * exceeding it.
 *
 * Returns nulls when there is no ratio to read — an amount missing, or a spent
 * of zero — so the card can leave those boxes quiet.
 */
export function roundAmounts({ got, spent }) {
  if (!Number.isFinite(got) || !Number.isFinite(spent) || got === 0 || spent === 0) {
    return { got: null, spent: null };
  }

  const ratio = Math.abs(got / spent);
  const sign = got / spent < 0 ? -1 : 1;

  // Convergents h/k of the ratio, smallest denominator first: each is the best
  // rational approximation the ratio has at that size, so the first one within
  // tolerance is the reduced whole-number ratio of the trade.
  let x = ratio;
  let [h0, h1] = [0, 1];
  let [k0, k1] = [1, 0];

  for (let step = 0; step < 40; step += 1) {
    const whole = Math.floor(x);
    const [h2, k2] = [whole * h1 + h0, whole * k1 + k0];
    [h0, h1] = [h1, h2];
    [k0, k1] = [k1, k2];

    if (Math.abs(h1 / k1 - ratio) <= 1e-9 * ratio) {
      const multiple = Math.max(1, Math.floor(Math.abs(spent) / k1 + 1e-9));
      return { got: sign * h1 * multiple, spent: k1 * multiple };
    }

    const remainder = x - whole;
    if (remainder < 1e-12 || k1 > 1e6) break;
    x = 1 / remainder;
  }

  return { got: null, spent: null };
}

/**
 * A whole Exchange chain — every round of one card, chained rather than
 * independent: each round spends what the round before it bought, so only the
 * first round's amount is an input.
 *
 * `spent` is what the first round trades away, and `rounds` is one entry per
 * round in order, each carrying the rate it goes at and the price of the item it
 * buys. The round trip closes on the item it started from, so `profit` is the
 * chain's gain counted in that item: what the last round ends holding, less what
 * the first round spent. It only exists because each round has its own rate — a
 * chain of rates that undid each other would land exactly where it started.
 *
 * Each round comes back as its own `spent` / `got` / `gold`; `totalGold` is
 * every round's goods added up, and `goldPerProfit` the gold tied up for each
 * one made. Every figure is null until the inputs it needs are set — a round
 * that can't be worked out carries null, and so does every round after it — so a
 * half-filled card stays quiet, and a break-even chain has no ratio to report
 * rather than an infinity.
 */
export function chainRun({ spent, rounds }) {
  const results = [];
  let carried = spent;

  for (const { rate, price } of rounds || []) {
    const round = duoRound({ spent: carried, rate, price });
    results.push({ spent: carried, got: round.got, gold: round.gold });
    carried = round.got;
  }

  const golds = results.map((round) => round.gold);
  const totalGold =
    golds.length > 0 && golds.every((gold) => gold != null)
      ? golds.reduce((sum, gold) => sum + gold, 0)
      : null;

  const end = results.length > 0 ? results[results.length - 1].got : null;
  const profit = spent == null || end == null ? null : end - spent;
  const goldPerProfit =
    profit == null || profit === 0 || totalGold == null ? null : totalGold / profit;

  return { rounds: results, totalGold, profit, goldPerProfit };
}

/**
 * A number for display, trimmed to `digits` significant figures and grouped in
 * thousands: 100 → "100", 0.98 → "0.98", 19800 → "19,800", 0.0000101 →
 * "0.0000101".
 *
 * Significant figures rather than a fixed decimal count because the same helper
 * prints a rate, a stack of currency and a profit per gold, which differ by
 * orders of magnitude — a fixed count would round the small ones away to "0".
 *
 * The grouping is pinned to en-US rather than the browser's locale: the figures
 * sit beside `<input type="number">` boxes, which are always dot-decimal, and a
 * locale that writes 0,98 and 19.800 would contradict what the box above says.
 */
export function formatRate(value, digits = 4) {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';

  const magnitude = Math.floor(Math.log10(Math.abs(value)));
  const decimals = Math.max(0, Math.min(12, digits - 1 - magnitude));
  const rounded = Number(value.toFixed(decimals));

  return rounded.toLocaleString('en-US', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  });
}

/**
 * A number with its thousands grouped and nothing else touched: 1234.5 →
 * "1,234.5". For the editable boxes, where `formatRate`'s significant figures
 * would round the display away from the value actually stored.
 */
export function groupNumber(value) {
  if (!Number.isFinite(value)) return '';
  return value.toLocaleString('en-US', { maximumFractionDigits: 20 });
}

/**
 * The Example Rate tab's rows: a ladder of rates written into the code to read
 * the Duo and Triple cards against, since the cards themselves only ever show
 * what is on them.
 *
 * A row is a pair of counts — `b` on the left, `a` on the right — and the tab
 * puts the rate between them divided through to a single right-hand one:
 * `3 ── 0.6 : 1 ── 5`. The list is written in order of that rate, from just
 * above nothing up to just under two and a half, and every row is a fraction
 * rather than a whole number, so a rate a card lands on can be placed between
 * two of them.
 */
export const EXAMPLE_RATES = [
  { b: 1, a: 5 }, // 0.2
  { b: 1, a: 4 }, // 0.25
  { b: 1, a: 3 }, // 0.333
  { b: 2, a: 5 }, // 0.4
  { b: 1, a: 2 }, // 0.5
  { b: 3, a: 5 }, // 0.6
  { b: 2, a: 3 }, // 0.667
  { b: 3, a: 4 }, // 0.75
  { b: 4, a: 5 }, // 0.8
  { b: 6, a: 5 }, // 1.2
  { b: 5, a: 4 }, // 1.25
  { b: 4, a: 3 }, // 1.333
  { b: 3, a: 2 }, // 1.5
  { b: 5, a: 3 }, // 1.667
  { b: 7, a: 4 }, // 1.75
];

/**
 * A rate to a fixed count of decimals — two by default. `formatRate` trims to
 * significant figures instead, which is right for a figure the card has worked
 * out but wrong for a column of them: it would print 0.667 beside 19.5. The
 * Example Rate tab's ladder is written in this so every row is the same shape.
 */
export function formatRateFixed(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

/** "3 items" — the Exchange Cost tab's header line and the System summary. */
export function summarizeExchangeCosts(entries) {
  const count = (entries || []).length;
  return `${count} item${count === 1 ? '' : 's'}`;
}
