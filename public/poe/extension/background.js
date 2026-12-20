/**
 * The worker half: takes the snippet, runs the trade search and opens the
 * result.
 *
 * Manifest V3 forbids eval/`new Function` in extension code, so the snippet is
 * not executed verbatim — the three `const` declarations it is built from are
 * read back out of the text instead. They come from
 * `buildTradeSearchSnippet` in lib/poe.js, which always emits:
 *
 *   const url = "…";   const api = "…";   const payload = {…};
 *
 * If that shape changes, this reader has to change with it.
 */
function constant(script, name) {
  const match = script.match(new RegExp(`^\\s*const ${name} = (.+);\\s*$`, 'm'));
  if (!match) throw new Error(`Could not read "${name}" from the snippet.`);
  try {
    return JSON.parse(match[1]);
  } catch (e) {
    throw new Error(`"${name}" in the snippet is not valid JSON.`);
  }
}

const TRADE_API_PREFIX = 'https://www.pathofexile.com/api/trade2/search/';
const TRADE_URL_PREFIX = 'https://www.pathofexile.com/trade2/search/';

async function runTradeScript(script) {
  const url = constant(script, 'url');
  const api = constant(script, 'api');
  const payload = constant(script, 'payload');

  if (typeof api !== 'string' || !api.startsWith(TRADE_API_PREFIX)) {
    throw new Error('Refusing to call a non-trade API URL.');
  }
  if (typeof url !== 'string' || !url.startsWith(TRADE_URL_PREFIX)) {
    throw new Error('Refusing to open a non-trade search URL.');
  }

  const res = await fetch(api, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Trade API returned HTTP ${res.status}.`);

  const data = await res.json();
  if (!data || !data.id) throw new Error('Trade API returned no search id.');

  const results = `${url}/${data.id}`;
  await chrome.tabs.create({ url: results });
  return { total: data.total, url: results };
}

/**
 * The Save half: keeps the last search run on the trade site so the Trade tab
 * can turn it into a config. One slot, not a list — the app owns saved
 * searches, and a second copy here would only need its own sync rules.
 */
async function saveCapture(capture) {
  if (!capture || typeof capture !== 'object' || !capture.payload || !capture.payload.query) {
    throw new Error('The captured search had no query.');
  }

  await chrome.storage.local.set({ capturedSearch: { ...capture, at: new Date().toISOString() } });
  return { league: capture.league || '' };
}

const LEAGUES_ENDPOINT = 'https://www.pathofexile.com/api/trade2/data/leagues';
const STATS_ENDPOINT = 'https://www.pathofexile.com/api/trade2/data/stats';
const STATS_TTL_MS = 6 * 60 * 60 * 1000;
let statsTable = null;

async function fetchPoe2Leagues() {
  const res = await fetch(LEAGUES_ENDPOINT, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();
  const leagues = (data.result || [])
    .filter((l) => l && l.realm === 'poe2' && l.id)
    .map((l) => l.id);
  if (leagues.length === 0) throw new Error('No poe2 leagues returned');
  return { leagues };
}

async function loadStatsTable() {
  if (statsTable && Date.now() - statsTable.at < STATS_TTL_MS) return statsTable.map;

  const res = await fetch(STATS_ENDPOINT, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();
  const map = {};
  for (const group of data.result || []) {
    for (const entry of group.entries || []) {
      if (entry && entry.id) map[entry.id] = entry.text;
    }
  }
  if (Object.keys(map).length === 0) throw new Error('No stats returned');

  statsTable = { at: Date.now(), map };
  return map;
}

async function fetchPoe2StatTexts(ids) {
  const wanted = [
    ...new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === 'string' && id)),
  ];
  if (wanted.length === 0) return { texts: {} };

  const map = await loadStatsTable();
  const texts = {};
  for (const id of wanted) {
    if (map[id]) texts[id] = map[id];
  }
  return { texts };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;

  if (msg.type === 'RUN_TRADE_SCRIPT') {
    runTradeScript(msg.script)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((e) => sendResponse({ ok: false, error: e.message }));

    // Keeps the message channel open for the reply above, which is async.
    return true;
  }

  if (msg.type === 'SAVE_CAPTURE') {
    saveCapture(msg.capture)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }

  if (msg.type === 'FETCH_POE2_LEAGUES') {
    fetchPoe2Leagues()
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((e) => sendResponse({ ok: false, reason: e.message || 'Request failed' }));
    return true;
  }

  if (msg.type === 'FETCH_POE2_STAT_TEXTS') {
    fetchPoe2StatTexts(msg.ids)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((e) => sendResponse({ ok: false, reason: e.message || 'Request failed', texts: {} }));
    return true;
  }
});
