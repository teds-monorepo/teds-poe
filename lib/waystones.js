/**
 * Pure Path of Exile 2 (1.0.0) Waystone modifier definitions, stash regex
 * builder, and trade search payload builder.
 */

export const WAYSTONE_MAX_REGEX_LENGTH = 250;

export const WAYSTONE_MAP_FILTERS = [
  { id: 'map_tier', label: 'Waystone Tier', unit: '', defaultMin: 1, defaultMax: 16 },
  { id: 'map_magic_monsters', label: 'Monster Effectiveness', unit: '%', regexPrefix: 'r ef.*\\+' },
  { id: 'map_rare_monsters', label: 'Monster Rarity', unit: '%', regexPrefix: 'r rar.*\\+' },
  { id: 'map_iir', label: 'Item Rarity', unit: '%', regexPrefix: 'm rar.*\\+' },
  { id: 'map_packsize', label: 'Pack Size', unit: '%', regexPrefix: 'k s.*\\+' },
  { id: 'map_bonus', label: 'Waystone Drop Chance', unit: '%', regexPrefix: 'p c.*\\+' },
  { id: 'map_revives', label: 'Revives', unit: '', defaultMin: 0, defaultMax: 6 },
];

export const WAYSTONE_PREFIXES = [
  {
    id: 'wp-fire',
    statId: 'explicit.stat_92381065',
    name: 'Infernal',
    desc: 'Monsters deal (5–24)% of Damage as Extra Fire',
    regex: 'extra fire',
    rewards: ['+16% Monster Effectiveness', '+15% Waystones'],
  },
  {
    id: 'wp-cold',
    statId: 'explicit.stat_211727',
    name: 'Frostbitten',
    desc: 'Monsters deal (5–24)% of Damage as Extra Cold',
    regex: 'extra cold',
    rewards: ['+14% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'wp-light',
    statId: 'explicit.stat_512071314',
    name: 'Thunderous',
    desc: 'Monsters deal (5–24)% of Damage as Extra Lightning',
    regex: 'extra ligh',
    rewards: ['+8% Pack Size', '+15% Waystones'],
  },
  {
    id: 'wp-chaos',
    statId: 'explicit.stat_2200661314',
    name: 'Profane',
    desc: 'Monsters deal (5–24)% of Damage as Extra Chaos',
    regex: 'extra cha',
    rewards: ['+15% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'wp-dmg',
    statId: 'explicit.stat_1890519597',
    name: 'Painful',
    desc: '(5–24)% increased Monster Damage',
    regex: 'd monster da',
    rewards: ['+25% Monster Rarity', '+20% Waystones'],
  },
  {
    id: 'wp-speed',
    statId: 'explicit.stat_3909654181',
    name: 'Fleeting',
    desc: 'Monsters have (10–15)% increased Attack, Cast and Movement Speed',
    regex: 'attack, cast',
    rewards: ['+9% Pack Size', '+25% Waystones'],
  },
  {
    id: 'wp-crit',
    statId: 'explicit.stat_57326096',
    name: 'Destructive',
    desc: 'Monsters have (80–300)% increased Critical Hit Chance, +(11–30)% Critical Damage Bonus',
    regex: 'critical hit ch',
    rewards: ['+9% Pack Size', '+15% Waystones'],
  },
  {
    id: 'wp-life',
    statId: 'explicit.stat_95249895',
    name: 'Tough',
    desc: '(10–30)% more Monster Life',
    regex: 'monster li',
    rewards: ['+23% Monster Rarity', '+15% Waystones'],
  },
  {
    id: 'wp-pen',
    statId: 'explicit.stat_1898978455',
    name: 'Penetrating',
    desc: 'Monster Damage Penetrates (6–16)% Elemental Resistances',
    regex: 'penetrates',
    rewards: ['+16% Item Rarity', '+20% Waystones'],
  },
  {
    id: 'wp-armour',
    statId: 'explicit.stat_1879340377',
    name: 'Shattering',
    desc: 'Monsters Break Armour equal to (15–45)% of Physical Damage dealt',
    regex: 'break arm',
    rewards: ['+19% Monster Rarity', '+10% Waystones'],
  },
  {
    id: 'wp-poison',
    statId: 'explicit.stat_95221307',
    name: 'Venomous',
    desc: 'Monsters have (13–40)% chance to Poison on Hit',
    regex: 'to poison',
    rewards: ['+7% Pack Size', '+10% Waystones'],
  },
  {
    id: 'wp-bleed',
    statId: 'explicit.stat_2506820610',
    name: 'Puncturing',
    desc: 'Monsters have (5–25)% chance to inflict Bleeding on Hit',
    regex: 'bleeding',
    rewards: ['+13% Monster Effectiveness', '+10% Waystones'],
  },
  {
    id: 'wp-stun',
    statId: 'explicit.stat_115425161',
    name: 'Impacting',
    desc: 'Monsters have (50–110)% increased Stun Buildup',
    regex: 'stun buildup',
    rewards: ['+13% Monster Effectiveness', '+15% Waystones'],
  },
  {
    id: 'wp-acc',
    statId: 'explicit.stat_1588049749',
    name: 'Precise',
    desc: 'Monsters have (10–50)% increased Accuracy Rating',
    regex: 'accuracy',
    rewards: ['+7% Pack Size', '+10% Waystones'],
  },
];

export const WAYSTONE_SUFFIXES = [
  {
    id: 'ws-maxres',
    statId: 'explicit.stat_3376488707',
    name: 'of Exposure',
    desc: '-(10–3)% maximum Player Resistances',
    regex: 'maximum pl',
    rewards: ['+10% Pack Size', '+25% Waystones'],
  },
  {
    id: 'ws-recov',
    statId: 'explicit.stat_4181072906',
    name: 'of Smothering',
    desc: 'Players have (40–20)% less Recovery Rate of Life and Energy Shield',
    regex: 'less recov',
    rewards: ['+15% Item Rarity', '+20% Waystones'],
  },
  {
    id: 'ws-cd',
    statId: 'explicit.stat_941368244',
    name: 'of Fatigue',
    desc: 'Players have (30–15)% less Cooldown Recovery Rate',
    regex: 'cooldown',
    rewards: ['+12% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'ws-flask',
    statId: 'explicit.stat_2549889921',
    name: 'of Drought',
    desc: 'Players gain (35–20)% reduced Flask Charges',
    regex: 'flask ch',
    rewards: ['+7% Pack Size', '+15% Waystones'],
  },
  {
    id: 'ws-ignited',
    statId: 'explicit.stat_133340941',
    name: 'of Flames',
    desc: 'Area has patches of Ignited Ground',
    regex: 'ignited g',
    rewards: ['+15% Monster Effectiveness', '+15% Waystones'],
  },
  {
    id: 'ws-chilled',
    statId: 'explicit.stat_349586058',
    name: 'of Sleet',
    desc: 'Area has patches of Chilled Ground',
    regex: 'chilled g',
    rewards: ['+12% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'ws-shocked',
    statId: 'explicit.stat_3477720557',
    name: 'of Shocking',
    desc: 'Area has patches of Shocked Ground',
    regex: 'shocked g',
    rewards: ['+7% Pack Size', '+15% Waystones'],
  },
  {
    id: 'ws-temp',
    statId: 'explicit.stat_1629357380',
    name: 'of Slowing',
    desc: 'Players are periodically Cursed with Temporal Chains',
    regex: 'temporal',
    rewards: ['+8% Pack Size', '+20% Waystones'],
  },
  {
    id: 'ws-eleweak',
    statId: 'explicit.stat_554690751',
    name: 'of Erosion',
    desc: 'Players are periodically Cursed with Elemental Weakness',
    regex: 'elemental w',
    rewards: ['+13% Item Rarity', '+20% Waystones'],
  },
  {
    id: 'ws-enfeeble',
    statId: 'explicit.stat_2029171424',
    name: 'of Enfeebling',
    desc: 'Players are periodically Cursed with Enfeeble',
    regex: 'enfeeble',
    rewards: ['+16% Monster Effectiveness', '+20% Waystones'],
  },
  {
    id: 'ws-res',
    statId: 'explicit.stat_1054098949',
    name: 'of the Prism',
    desc: '+(20–40)% Monster Elemental Resistances',
    regex: 'monster el',
    rewards: ['+14% Item Rarity', '+10% Waystones'],
  },
  {
    id: 'ws-critred',
    statId: 'explicit.stat_337935900',
    name: 'of Obstruction',
    desc: 'Monsters take (15–30)% reduced Extra Damage from Critical Hits',
    regex: 'extra damage from cr',
    rewards: ['+18% Monster Rarity', '+10% Waystones'],
  },
  {
    id: 'ws-curse',
    statId: 'explicit.stat_3796523155',
    name: 'of Hexwarding',
    desc: '(50–20)% less effect of Curses on Monsters',
    regex: 'effect of cu',
    rewards: ['+10% Item Rarity', '+10% Waystones'],
  },
  {
    id: 'ws-thresh',
    statId: 'explicit.stat_1994551050',
    name: 'of the Unwavering',
    desc: 'Monsters have (30–79)% increased Stun & Ailment Threshold',
    regex: 'ailment th',
    rewards: ['+13% Monster Effectiveness', '+10% Waystones'],
  },
  {
    id: 'ws-ailment',
    statId: 'explicit.stat_3877264671',
    name: 'of Overpowering',
    desc: 'Monster have (60–130)% increased Elemental Ailment Application',
    regex: 'ailment ap',
    rewards: ['+11% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'ws-es',
    statId: 'explicit.stat_2887760183',
    name: 'of Buffering',
    desc: 'Monsters gain (12–25)% of maximum Life as Extra maximum Energy Shield',
    regex: 'extra maximum en',
    rewards: ['+13% Item Rarity', '+15% Waystones'],
  },
  {
    id: 'ws-armoured',
    statId: 'explicit.stat_2539290279',
    name: 'of Enduring',
    desc: 'Monsters are Armoured',
    regex: 'are armou',
    rewards: ['+18% Monster Rarity', '+15% Waystones'],
  },
  {
    id: 'ws-evasive',
    statId: 'explicit.stat_2570249991',
    name: 'of Evasion',
    desc: 'Monsters are Evasive',
    regex: 'are evasi',
    rewards: ['+6% Pack Size', '+15% Waystones'],
  },
];

function digitClass(lo, hi) {
  if (lo === hi) return String(lo);
  if (lo === 0 && hi === 9) return '\\d';
  if (hi - lo === 1) return `[${lo}${hi}]`;
  return `[${lo}-${hi}]`;
}

function sameLengthRangeRegex(loStr, hiStr) {
  const len = loStr.length;
  if (len === 1) return digitClass(Number(loStr), Number(hiStr));

  const a = Number(loStr[0]);
  const b = Number(hiStr[0]);
  const loRest = loStr.slice(1);
  const hiRest = hiStr.slice(1);
  const allZeros = '0'.repeat(len - 1);
  const allNines = '9'.repeat(len - 1);
  const wildTail = '\\d'.repeat(len - 1);

  if (a === b) {
    if (loRest === allZeros && hiRest === allNines) return `${a}${wildTail}`;
    const inner = sameLengthRangeRegex(loRest, hiRest);
    return `${a}${wrapGroup(inner)}`;
  }

  const parts = [];
  let midLo = a;
  let midHi = b;

  if (loRest !== allZeros) {
    const inner = sameLengthRangeRegex(loRest, allNines);
    parts.push(`${a}${wrapGroup(inner)}`);
    midLo = a + 1;
  }

  if (hiRest !== allNines) {
    midHi = b - 1;
  }

  if (midLo <= midHi) {
    parts.push(`${digitClass(midLo, midHi)}${wildTail}`);
  }

  if (hiRest !== allNines) {
    const inner = sameLengthRangeRegex(allZeros, hiRest);
    parts.push(`${b}${wrapGroup(inner)}`);
  }

  return parts.join('|');
}

function buildBoundedNumberRegex(min, max) {
  const lo = Math.max(0, Math.floor(min));
  const hi = Math.floor(max);
  if (lo > hi) return '';
  if (lo === hi) return String(lo);

  const parts = [];
  let cur = lo;
  while (cur <= hi) {
    const len = String(cur).length;
    const lenMax = Math.min(hi, 10 ** len - 1);
    parts.push(sameLengthRangeRegex(String(cur), String(lenMax)));
    cur = lenMax + 1;
  }
  return parts.join('|');
}

function buildMinNumberRegex(min) {
  const n = Math.max(0, Math.ceil(min));
  if (n === 0) return '\\d+';
  const digits = String(n).length;
  const maxSameLen = 10 ** digits - 1;
  const sameLen = buildBoundedNumberRegex(n, maxSameLen);
  return `${sameLen}|\\d{${digits + 1},}`;
}

export function buildNumberRangeRegex(min, max) {
  if (min == null && max == null) return '';
  if (min != null && max != null) return buildBoundedNumberRegex(min, max);
  if (min != null) return buildMinNumberRegex(min);
  return buildBoundedNumberRegex(0, max);
}

function wrapGroup(pattern) {
  return pattern.includes('|') ? `(${pattern})` : pattern;
}

function buildMapFilterRegexTokens(mapFilters) {
  if (!mapFilters) return [];
  const tokens = [];

  for (const def of WAYSTONE_MAP_FILTERS) {
    const entry = mapFilters[def.id];
    if (!entry) continue;
    const min = parseBound(entry.min);
    const max = parseBound(entry.max);
    if (min == null && max == null) continue;

    if (def.id === 'map_tier') {
      const lo = min != null ? Math.max(def.defaultMin, Math.ceil(min)) : def.defaultMin;
      const hi = max != null ? Math.min(def.defaultMax, Math.floor(max)) : def.defaultMax;
      if (lo > hi) continue;
      const pat = buildBoundedNumberRegex(lo, hi);
      if (pat) tokens.push(`"er ${wrapGroup(pat)}\\)"`);
      continue;
    }

    if (def.id === 'map_revives') {
      const lo = min != null ? Math.max(def.defaultMin, Math.ceil(min)) : def.defaultMin;
      const hi = max != null ? Math.min(def.defaultMax, Math.floor(max)) : def.defaultMax;
      if (lo > hi) continue;
      const pat = buildBoundedNumberRegex(lo, hi);
      if (pat) tokens.push(`"le: ${wrapGroup(pat)}"`);
      continue;
    }

    const pat = buildNumberRangeRegex(min, max);
    if (pat) {
      tokens.push(`"${def.regexPrefix}${wrapGroup(pat)}%"`);
    }
  }

  return tokens;
}

export function buildWaystoneRegex(mods, mapFilters = {}) {
  const tokens = buildMapFilterRegexTokens(mapFilters);

  const seen = new Set();
  const modParts = [];
  for (const mod of mods || []) {
    if (!mod || !mod.regex || seen.has(mod.regex)) continue;
    seen.add(mod.regex);
    modParts.push(mod.regex);
  }
  if (modParts.length > 0) {
    tokens.push(`"${modParts.join('|')}"`);
  }

  return tokens.join(' ');
}

function uniqueStatFilters(mods) {
  const seen = new Set();
  const filters = [];
  for (const mod of mods) {
    if (!mod || !mod.statId || seen.has(mod.statId)) continue;
    seen.add(mod.statId);
    filters.push({ id: mod.statId });
  }
  return filters;
}

function parseBound(raw) {
  if (raw === '' || raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function buildWaystoneTradePayload(selectedIds, mapFilters = {}) {
  const hasSelected = selectedIds && selectedIds.size > 0;
  const prefixFilters = hasSelected
    ? uniqueStatFilters(WAYSTONE_PREFIXES.filter((m) => selectedIds.has(m.id)))
    : [];
  const suffixFilters = hasSelected
    ? uniqueStatFilters(WAYSTONE_SUFFIXES.filter((m) => selectedIds.has(m.id)))
    : [];

  const mapFilterEntries = {};
  for (const def of WAYSTONE_MAP_FILTERS) {
    const entry = mapFilters?.[def.id];
    if (!entry) continue;
    const min = parseBound(entry.min);
    const max = parseBound(entry.max);
    if (min == null && max == null) continue;
    const range = {};
    if (min != null) range.min = min;
    if (max != null) range.max = max;
    mapFilterEntries[def.id] = range;
  }

  const hasMapFilters = Object.keys(mapFilterEntries).length > 0;
  if (prefixFilters.length === 0 && suffixFilters.length === 0 && !hasMapFilters) return null;

  const stats = [];

  if (prefixFilters.length > 0) {
    stats.push({
      type: 'count',
      filters: prefixFilters,
      value: { min: 1 },
    });
  }

  if (suffixFilters.length > 0) {
    stats.push({
      type: 'count',
      filters: suffixFilters,
      value: { min: 1 },
    });
  }

  const filters = {
    type_filters: {
      filters: {
        category: { option: 'map.waystone' },
      },
    },
  };

  if (hasMapFilters) {
    filters.map_filters = { filters: mapFilterEntries };
  }

  return {
    query: {
      status: { option: 'securable' },
      filters,
      stats: stats.length > 0 ? stats : [{ type: 'and', filters: [] }],
    },
    sort: { price: 'asc' },
  };
}
