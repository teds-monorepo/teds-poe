/**
 * Pure Path of Exile 2 Precursor Tablet modifier definitions, stash regex
 * builder, and trade search payload builder.
 *
 * Modifiers in each tablet's Prefix and Suffix lists are ordered from highest
 * to lowest trade/sell value.
 */

export const TABLET_MAX_REGEX_LENGTH = 250;

const GENERAL_PREFIXES = [
  {
    id: 'p-eff',
    statId: 'explicit.stat_2065500219',
    name: "Challenger's",
    desc: 'Monsters have (10–15)% increased Effectiveness',
    regex: 's have \\d+% i',
  },
  {
    id: 'p-rare',
    statId: 'explicit.stat_3793155082',
    name: 'Brimming',
    desc: 'Map has (25–35)% increased number of Rare Monsters',
    regex: 'r of rare',
  },
  {
    id: 'p-rarity',
    statId: 'explicit.stat_2306002879',
    name: "Collector's",
    desc: '(8–12)% increased Rarity of Items found in Map',
    regex: 'rarity of items f',
  },
  {
    id: 'p-pack',
    statId: 'explicit.stat_2017682521',
    name: 'Breeding',
    desc: '(5–7)% increased Pack Size in Map',
    regex: 'pack size in',
  },
  {
    id: 'p-mr',
    statId: 'explicit.stat_4142653832',
    name: 'Abounding',
    desc: 'Map has (15–20)% increased Monster Rarity',
    regex: 'd monster r',
  },
  {
    id: 'p-magic',
    statId: 'explicit.stat_3873704640',
    name: 'Teeming',
    desc: 'Map has (30–40)% increased Magic Monsters',
    regex: 'd magic m',
  },
  {
    id: 'p-exp',
    statId: 'explicit.stat_57434274',
    name: 'Elevated',
    desc: '(12–18)% increased Experience gain in Map',
    regex: 'ce gain',
  },
  {
    id: 'p-gold',
    statId: 'explicit.stat_1276056105',
    name: 'Bountiful',
    desc: '(25–35)% increased Gold found in Map',
    regex: 'd gold',
  },
  {
    id: 'p-spirit',
    statId: 'explicit.stat_358129101',
    name: "Azmeri's",
    desc: 'Map contains an additional Azmeri Spirit',
    regex: 'onal azm',
  },
  {
    id: 'p-ess',
    statId: 'explicit.stat_395808938',
    name: 'Crystallised',
    desc: 'Map contains an additional Essence',
    regex: 'onal ess',
  },
  {
    id: 'p-exile',
    statId: 'explicit.stat_3550168289',
    name: 'Exiled',
    desc: 'Map is inhabited by an additional Rogue Exile',
    regex: 'inhabited',
  },
  {
    id: 'p-chests',
    statId: 'explicit.stat_231864447',
    name: "Treasurer's",
    desc: 'Map contains (2–3) additional Rare Chests',
    regex: 'rare che',
  },
  {
    id: 'p-summon',
    statId: 'explicit.stat_2839545956',
    name: "Summoner's",
    desc: 'Map contains an additional Summoning Circle',
    regex: 'onal sum',
  },
];

const JACKPOT_SUFFIX = {
  id: 's-rand-mod',
  statId: 'explicit.stat_588512487',
  name: 'of Undertaking',
  desc: 'Map has 1 additional random Modifier',
  regex: 'dom mod',
};

const OTHER_GENERAL_SUFFIXES = [
  {
    id: 's-uniq-mod',
    statId: 'explicit.stat_3371085671',
    name: 'of Contest',
    desc: 'Unique Monsters have 1 additional Rare Modifier',
    regex: 'ue monsters h',
  },
  {
    id: 's-waystone',
    statId: 'explicit.stat_2777224821',
    name: 'of the Cartographer',
    desc: '(30–40)% increased Quantity of Waystones found in Map',
    regex: 'waystones f',
  },
  {
    id: 's-box-add',
    statId: 'explicit.stat_3240183538',
    name: 'of the Antiquarian',
    desc: 'Map contains an additional Strongbox',
    regex: 'onal str',
  },
  {
    id: 's-shrine-add',
    statId: 'explicit.stat_1468737867',
    name: 'of the Devoted',
    desc: 'Map contains an additional Shrine',
    regex: 'onal shr',
  },
  {
    id: 's-spirit-ch',
    statId: 'explicit.stat_3815617979',
    name: 'of Spirits',
    desc: 'Map has (70–100)% increased chance to contain Azmeri Spirits',
    regex: 'ain azm',
  },
  {
    id: 's-box-ch',
    statId: 'explicit.stat_4279535856',
    name: 'of Strongboxes',
    desc: 'Map has (70–100)% increased chance to contain Strongboxes',
    regex: 'ain str',
  },
  {
    id: 's-ess-ch',
    statId: 'explicit.stat_1825943485',
    name: 'of the Essence',
    desc: 'Map has (70–100)% increased chance to contain Essences',
    regex: 'ain ess',
  },
  {
    id: 's-exile-ch',
    statId: 'explicit.stat_1352729973',
    name: 'of the Exile',
    desc: 'Map has (70–100)% increased chance to contain Rogue Exiles',
    regex: 'ain rog',
  },
  {
    id: 's-shrine-ch',
    statId: 'explicit.stat_689816330',
    name: 'of Shrines',
    desc: 'Map has (70–100)% increased chance to contain Shrines',
    regex: 'ain shr',
  },
  {
    id: 's-summon-ch',
    statId: 'explicit.stat_267210597',
    name: 'of the Summoning',
    desc: 'Map has (70–100)% increased chance to contain a Summoning Circle',
    regex: 'ain a sum',
  },
];

const GENERAL_SUFFIXES = [JACKPOT_SUFFIX, ...OTHER_GENERAL_SUFFIXES];

const BREACH_SUFFIXES = [
  {
    id: 'sb-stab',
    statId: 'explicit.stat_3762913035',
    name: 'of the Invasion',
    desc: 'Unstable Breaches in Map spawn (1–2) additional Rare Monsters when Stabilised',
    regex: 'stabilis',
    specific: true,
  },
  {
    id: 'sb-eff',
    statId: 'explicit.stat_2895378479',
    name: 'of the Hand',
    desc: '(5–20)% increased Effectiveness of Rare Breach Monsters in Map',
    regex: 'rare bre',
    specific: true,
  },
  {
    id: 'sb-pack',
    statId: 'explicit.stat_1210760818',
    name: 'of the Horde',
    desc: 'Breaches in Map have (5–15)% increased Pack Size',
    regex: 'hes.+pack',
    specific: true,
  },
  {
    id: 'sb-hive',
    statId: 'explicit.stat_2778285247',
    name: 'of the Flow',
    desc: '(30–60)% increased Quantity of Hiveblood found in Map',
    regex: 'hiveb',
    specific: true,
  },
  {
    id: 'sb-womb-q',
    statId: 'explicit.stat_472809816',
    name: 'of the Form',
    desc: '(30–60)% increased Quantity of Wombgifts found in Map',
    regex: 'of wombg',
    specific: true,
  },
  {
    id: 'sb-womb-l',
    statId: 'explicit.stat_2889272422',
    name: 'of the Flesh',
    desc: 'Wombgifts have (10–30)% chance to drop one Level higher in Map',
    regex: 'level hi',
    specific: true,
  },
  {
    id: 'sb-vruun',
    statId: 'explicit.stat_2433436306',
    name: 'of the Commander',
    desc: 'Unstable Breaches in Map have (20–50)% increased chance to contain Vruun, Marshal of Xesht',
    regex: 'vruun',
    specific: true,
  },
];

const DELIRIUM_SUFFIXES = [
  {
    id: 'sd-frac',
    statId: 'explicit.stat_551040294',
    name: 'of Mirrors',
    desc: 'Delirium Fog in Map spawns (15–30)% increased Fracturing Mirrors',
    regex: 'fractur',
    specific: true,
  },
  {
    id: 'sd-shard',
    statId: 'explicit.stat_900933517',
    name: 'of Shattering',
    desc: 'Delirium Fog in Map spawns (12–26)% increased Mirror Shards',
    regex: 'mirror sh',
    specific: true,
  },
  {
    id: 'sd-simp',
    statId: 'explicit.stat_3836551197',
    name: 'of the Simulacrum',
    desc: '(15–30)% increased Stack size of Simulacrum Splinters found in Map',
    regex: 'simulac',
    specific: true,
  },
  {
    id: 'sd-pack',
    statId: 'explicit.stat_3465791711',
    name: 'of Persecution',
    desc: 'Delirium Monsters in Map have (15–30)% increased Pack Size',
    regex: 'rium mon',
    specific: true,
  },
  {
    id: 'sd-boss',
    statId: 'explicit.stat_3962960008',
    name: 'of Phobia',
    desc: 'Delirium Encounters in Map are (15–30)% more likely to spawn Unique Bosses',
    regex: 'unique b',
    specific: true,
  },
  {
    id: 'sd-delir',
    statId: 'explicit.stat_1769611692',
    name: 'of Madness',
    desc: 'Delirium Fog in Map applies (15–30)% increased Deliriousness to Players',
    regex: 'delirious',
    specific: true,
  },
  {
    id: 'sd-pause',
    statId: 'explicit.stat_2323782229',
    name: 'of Freeze Time',
    desc: 'Slaying Rare Monsters in Map pauses the Delirium Mirror Timer for (3–5) seconds',
    regex: 'pauses',
    specific: true,
  },
  {
    id: 'sd-slow',
    statId: 'explicit.stat_3350944114',
    name: 'of the Unending',
    desc: 'Delirium Fog in Map dissipates (20–30)% slower',
    regex: 'slower',
    specific: true,
  },
  {
    id: 'sd-last',
    statId: 'explicit.stat_3226351972',
    name: 'of Eternity',
    desc: 'Delirium Fog in Map lasts (6–12) additional seconds before dissipating',
    regex: 'lasts',
    specific: true,
  },
];

const EXPEDITION_SUFFIXES = [
  {
    id: 'se-rem',
    statId: 'explicit.stat_3653794255',
    name: 'of Remnants',
    desc: 'Expeditions have +(30–40)% Surpassing chance to contain an additional Verisium Remnant',
    regex: 'nal verisium r',
    specific: true,
  },
  {
    id: 'se-dup',
    statId: 'explicit.stat_779964546',
    name: 'of Twins',
    desc: 'Expeditions have +(30–40)% Surpassing chance to Duplicate Runic Monsters in Map',
    regex: 'duplicat',
    specific: true,
  },
  {
    id: 'se-rmod',
    statId: 'explicit.stat_3871299443',
    name: 'of Ancient Fiends',
    desc: 'Verisium Remnants have +(25–35)% chance to add an additional Runic Modifier in Map',
    regex: 'runic mod',
    specific: true,
  },
  {
    id: 'se-log',
    statId: 'explicit.stat_1083387327',
    name: 'of Knowledge',
    desc: '(15–25)% increased Quantity of Expedition Logbooks dropped by Runic Monsters in Map',
    regex: 'logbook',
    specific: true,
  },
  {
    id: 'se-ice',
    statId: 'explicit.stat_1183698646',
    name: 'of Preservation',
    desc: 'Expeditions contain 1 Additional Boss encased in ice in Map',
    regex: 'in ice',
    specific: true,
  },
  {
    id: 'se-mark',
    statId: 'explicit.stat_1640965354',
    name: 'of Runes',
    desc: 'Map contains (15–25)% increased number of Runic Monster Markers',
    regex: 'markers',
    specific: true,
  },
  {
    id: 'se-rar',
    statId: 'explicit.stat_2905096233',
    name: 'of Power',
    desc: '(15–25)% increased Expedition Monster Rarity in Map',
    regex: 'ion mon',
    specific: true,
  },
  {
    id: 'se-ver',
    statId: 'explicit.stat_3520418269',
    name: 'of Verisium',
    desc: 'Monsters from Verisium Remnants drop (15–25)% increased Verisium',
    regex: 'ed veris',
    specific: true,
  },
  {
    id: 'se-unearth',
    statId: 'explicit.stat_3963944561',
    name: 'of Ancient Evil',
    desc: 'The first (1–2) unearthed Runic Monsters will be Rare Monsters in Map',
    regex: 'unearthed',
    specific: true,
  },
  {
    id: 'se-sentry',
    statId: 'explicit.stat_1109460697',
    name: 'of Sentinels',
    desc: 'Expeditions contain (1–2) Additional Verisium Sentries in Map',
    regex: 'verisium s',
    specific: true,
  },
  {
    id: 'se-box',
    statId: 'explicit.stat_181823691',
    name: 'of Treasure',
    desc: 'Expeditions contain (1–2) buried Strongboxes in Map',
    regex: 'buried',
    specific: true,
  },
  {
    id: 'se-vaal',
    statId: 'explicit.stat_2852112245',
    name: 'of the Past',
    desc: 'Expeditions contain (1–2) Vaal Relics in Map',
    regex: 'vaal rel',
    specific: true,
  },
  {
    id: 'se-aoe',
    statId: 'explicit.stat_3039133122',
    name: 'of the Demolition',
    desc: '(5–10)% increased Expedition Explosive Area of Effect in Map',
    regex: 'explosiv',
    specific: true,
  },
];

const RITUAL_SUFFIXES = [
  {
    id: 'sr-reroll-n',
    statId: 'explicit.stat_120737942',
    name: 'of Prayers',
    desc: 'Ritual Altars in Map allow rerolling Favours (1–3) additional times',
    regex: 'allow rer',
    specific: true,
  },
  {
    id: 'sr-omen',
    statId: 'explicit.stat_4219853180',
    name: 'of Omens',
    desc: 'Ritual Favours in Map have (35–70)% increased chance to be Omens',
    regex: 'be omens',
    specific: true,
  },
  {
    id: 'sr-reroll-c',
    statId: 'explicit.stat_2282052746',
    name: 'of the Dogma',
    desc: 'Rerolling Favours at Ritual Altars in Map costs (20–30)% reduced Tribute',
    regex: 'ling favours at',
    specific: true,
  },
  {
    id: 'sr-defer-c',
    statId: 'explicit.stat_1345835998',
    name: 'of Devotion',
    desc: 'Deferring Favours at Ritual Altars in Map costs (20–30)% reduced Tribute',
    regex: 'deferring',
    specific: true,
  },
  {
    id: 'sr-trib',
    statId: 'explicit.stat_159726667',
    name: 'of Sacrifice',
    desc: 'Monsters Sacrificed at Ritual Altars in Map grant (18–30)% increased Tribute',
    regex: 'sacrific',
    specific: true,
  },
  {
    id: 'sr-free',
    statId: 'explicit.stat_937291386',
    name: 'of the Occult',
    desc: 'Favours Rerolled at Ritual Altars in Map have (3–6)% chance to cost no Tribute',
    regex: 'no trib',
    specific: true,
  },
  {
    id: 'sr-reapp',
    statId: 'explicit.stat_28208665',
    name: 'of the Appeal',
    desc: 'Favours Deferred at Ritual Altars in Map reappear (25–40)% sooner',
    regex: 'reappear',
    specific: true,
  },
  {
    id: 'sr-rare',
    statId: 'explicit.stat_3979184174',
    name: 'of the Cult',
    desc: 'Revived Monsters from Ritual Altars in Map have (25–40)% increased chance to be Rare',
    regex: 'be rare',
    specific: true,
  },
  {
    id: 'sr-magic',
    statId: 'explicit.stat_1031644647',
    name: 'of the Foundling',
    desc: 'Revived Monsters from Ritual Altars in Map have (35–70)% increased chance to be Magic',
    regex: 'be magic',
    specific: true,
  },
];

const OVERSEER_SUFFIXES = [
  {
    id: 'so-qty',
    statId: 'explicit.stat_3119172063',
    name: 'of Hoards',
    desc: '(13–20)% increased Quantity of Items dropped by Map Bosses',
    regex: 'quantity of items',
    specific: true,
  },
  {
    id: 'so-rar',
    statId: 'explicit.stat_4255069232',
    name: 'of Treasure',
    desc: '(35–60)% increased Rarity of Items dropped by Map Bosses',
    regex: 'rarity of items d',
    specific: true,
  },
  {
    id: 'so-way',
    statId: 'explicit.stat_1457896329',
    name: 'of Pathways',
    desc: '(18–30)% increased Quantity of Waystones dropped by Map Bosses',
    regex: 'waystones d',
    specific: true,
  },
  {
    id: 'so-box',
    statId: 'explicit.stat_3240183538',
    name: 'of Compartments',
    desc: 'Map contains (1–2) additional Strongboxes',
    regex: 'onal str',
    specific: true,
  },
  {
    id: 'so-ess',
    statId: 'explicit.stat_395808938',
    name: 'of Crystals',
    desc: 'Map contains (1–2) additional Essences',
    regex: 'onal ess',
    specific: true,
  },
  {
    id: 'so-wisp',
    statId: 'explicit.stat_358129101',
    name: 'of Wisps',
    desc: 'Map contains (1–2) additional Azmeri Spirits',
    regex: 'onal azm',
    specific: true,
  },
  {
    id: 'so-shr',
    statId: 'explicit.stat_1468737867',
    name: 'of Worship',
    desc: 'Map contains (1–2) additional Shrines',
    regex: 'onal shr',
    specific: true,
  },
  {
    id: 'so-exp',
    statId: 'explicit.stat_3860150265',
    name: 'of Conquering',
    desc: 'Map Bosses grant (40–80)% increased Experience',
    regex: 'bosses gr',
    specific: true,
  },
];

const ABYSS_SUFFIXES = [
  {
    id: 'sa-four',
    statId: 'explicit.stat_2890355696',
    name: 'of Schisms',
    desc: 'Map has (20–40)% chance to contain four additional Abysses',
    regex: 'four add',
    specific: true,
  },
  {
    id: 'sa-add',
    statId: 'explicit.stat_3490187949',
    name: 'of Hollows',
    desc: 'Map contains 1 additional Abyss',
    regex: 'ains.+onal aby',
    specific: true,
  },
  {
    id: 'sa-desec',
    statId: 'explicit.stat_1710200734',
    name: 'of Ossification',
    desc: '(20–30)% increased chance for Desecrated Currency from Abysses in Map',
    regex: 'desecrat',
    specific: true,
  },
  {
    id: 'sa-rare',
    statId: 'explicit.stat_243380454',
    name: 'of Champions',
    desc: '(2–3) additional Rare Monsters are spawned from Abysses in Map',
    regex: 'spawned from',
    specific: true,
  },
  {
    id: 'sa-mod',
    statId: 'explicit.stat_2789248444',
    name: 'of Dark Power',
    desc: '(20–30)% increased chance for Abyssal monsters in Map to have Abyssal Modifiers',
    regex: 'abyssal mod',
    specific: true,
  },
  {
    id: 'sa-eff',
    statId: 'explicit.stat_664606484',
    name: 'of Escalation',
    desc: 'Abyssal Monsters have (8–12)% increased Effectiveness for each closed Pit, up to 100%',
    regex: 'closed pit',
    specific: true,
  },
  {
    id: 'sa-mon',
    statId: 'explicit.stat_944630113',
    name: 'of the Horde',
    desc: 'Abysses in Map spawn (20–30)% increased Monsters',
    regex: 'spawn \\d+% i',
    specific: true,
  },
  {
    id: 'sa-depth',
    statId: 'explicit.stat_2722831300',
    name: 'of the Depths',
    desc: 'Abysses in Map have (10–20)% increased chance to lead to an Abyssal Depths',
    regex: 'depths',
    specific: true,
  },
  {
    id: 'sa-rew',
    statId: 'explicit.stat_4256531808',
    name: 'of Treasures',
    desc: 'Abyss Pits in Map are twice as likely to have Rewards',
    regex: 'twice as',
    specific: true,
  },
];

const TEMPLE_SUFFIXES = [
  {
    id: 'st-cryst',
    statId: 'explicit.stat_1940774881',
    name: 'of Crystals',
    desc: '(5–10)% chance to gain an additional Crystal from Vaal Beacons in Map',
    regex: 'crystal',
    specific: true,
  },
  {
    id: 'st-boss',
    statId: 'explicit.stat_3937291366',
    name: 'of Vaal Boss',
    desc: '(10–25)% chance to add a Vaal Beacon Unique Monster to the Map',
    regex: 'beacon un',
    specific: true,
  },
  {
    id: 'st-extra',
    statId: 'explicit.stat_3294218801',
    name: 'of Extra Packs',
    desc: '1 extra pack of Monsters around Vaal Beacons in Map',
    regex: '1 extra p',
    specific: true,
  },
  {
    id: 'st-pack',
    statId: 'explicit.stat_890040946',
    name: 'of Vaal Pack Size',
    desc: '(10–30)% increased Pack Size for Monsters around Vaal Beacons in Map',
    regex: 'for mons',
    specific: true,
  },
  {
    id: 'st-summon',
    statId: 'explicit.stat_632698321',
    name: 'of Additional Monsters',
    desc: '(25–50)% increased chance Vaal Beacons summon additional Monsters in Map',
    regex: 's summon',
    specific: true,
  },
  {
    id: 'st-extra-c',
    statId: 'explicit.stat_1359775981',
    name: 'of Extra Packs Chance',
    desc: '(30–60)% chance for an extra pack of Monsters around Vaal Beacons in Map',
    regex: 'an extra p',
    specific: true,
  },
  {
    id: 'st-chest',
    statId: 'explicit.stat_2514439422',
    name: 'of Rare Chests',
    desc: '(30–60)% increased chance Vaal Beacon Chests are Rare in Map',
    regex: 'chests are',
    specific: true,
  },
];

export const TABLET_TYPES = [
  {
    id: 'irradiated',
    label: 'Irradiated',
    fullName: 'Irradiated Tablet',
    implicitStatId: 'implicit.stat_4041853756',
    prefixes: GENERAL_PREFIXES,
    suffixes: GENERAL_SUFFIXES,
  },
  {
    id: 'breach',
    label: 'Breach',
    fullName: 'Breach Tablet',
    implicitStatId: 'implicit.stat_2219129443',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...BREACH_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'delirium',
    label: 'Delirium',
    fullName: 'Delirium Tablet',
    implicitStatId: 'implicit.stat_3879011313',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...DELIRIUM_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'expedition',
    label: 'Expedition',
    fullName: 'Expedition Tablet',
    implicitStatId: 'implicit.stat_1714888636',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...EXPEDITION_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'ritual',
    label: 'Ritual',
    fullName: 'Ritual Tablet',
    implicitStatId: 'implicit.stat_3166002380',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...RITUAL_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'overseer',
    label: 'Overseer',
    fullName: 'Overseer Tablet',
    implicitStatId: 'implicit.stat_3376302538',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...OVERSEER_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'abyss',
    label: 'Abyss',
    fullName: 'Abyss Tablet',
    implicitStatId: 'implicit.stat_2369421690',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...ABYSS_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
  {
    id: 'temple',
    label: 'Temple',
    fullName: 'Temple Tablet',
    implicitStatId: 'implicit.stat_3035440454',
    prefixes: GENERAL_PREFIXES,
    suffixes: [JACKPOT_SUFFIX, ...TEMPLE_SUFFIXES, ...OTHER_GENERAL_SUFFIXES],
  },
];

export function buildTabletRegex(mods) {
  const seen = new Set();
  const parts = [];
  for (const mod of mods || []) {
    if (!mod || !mod.regex || seen.has(mod.regex)) continue;
    seen.add(mod.regex);
    parts.push(mod.regex);
  }
  if (parts.length === 0) return '';
  return `"${parts.join('|')}"`;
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

export function buildTabletTradePayload(tablet, selectedIds) {
  if (!tablet || !selectedIds || selectedIds.size === 0) return null;

  const prefixFilters = uniqueStatFilters(
    tablet.prefixes.filter((m) => selectedIds.has(m.id))
  );
  const suffixFilters = uniqueStatFilters(
    tablet.suffixes.filter((m) => selectedIds.has(m.id))
  );

  if (prefixFilters.length === 0 && suffixFilters.length === 0) return null;

  const stats = [
    {
      type: 'and',
      filters: [{ id: tablet.implicitStatId, value: { min: 10 } }],
    },
  ];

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

  return {
    query: {
      status: { option: 'securable' },
      filters: {
        type_filters: {
          filters: {
            category: { option: 'map.tablet' },
          },
        },
      },
      stats,
    },
    sort: { price: 'asc' },
  };
}
