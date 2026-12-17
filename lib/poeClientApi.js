'use client';

import { fetchPoe2Leagues, fetchStatTexts } from '@/app/actions';

const STATS_FALLBACK_URL = '/poe/poe2-stats.json';
const EXTENSION_ACK_TIMEOUT_MS = 300;
const EXTENSION_RESPONSE_TIMEOUT_MS = 15000;

let fallbackStatsPromise = null;

function requestViaExtension(type, extra = {}) {
  if (typeof window === 'undefined') {
    return Promise.resolve({ ok: false, reason: 'No window' });
  }

  const requestId = Math.random().toString(36).slice(2) + Date.now().toString(36);

  return new Promise((resolve) => {
    let settled = false;
    let acked = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(ackTimer);
      clearTimeout(respTimer);
      window.removeEventListener('message', onMessage);
      resolve(result);
    };

    const onMessage = (event) => {
      if (event.source !== window) return;
      const data = event.data;
      if (!data || data.source !== 'TEDSTOOLS' || data.requestId !== requestId) return;

      if (data.type === 'FETCH_ACK') {
        acked = true;
        clearTimeout(ackTimer);
      } else if (data.type === 'FETCH_RESULT') {
        finish(data.result || { ok: false, reason: 'Empty extension response' });
      }
    };

    const ackTimer = setTimeout(() => {
      if (!acked) finish({ ok: false, reason: 'Extension not installed' });
    }, EXTENSION_ACK_TIMEOUT_MS);

    const respTimer = setTimeout(() => {
      finish({ ok: false, reason: 'Extension request timed out' });
    }, EXTENSION_RESPONSE_TIMEOUT_MS);

    window.addEventListener('message', onMessage);
    window.postMessage({ source: 'TEDSTOOLS', type, requestId, ...extra }, '*');
  });
}

async function loadFallbackStats() {
  if (!fallbackStatsPromise) {
    fallbackStatsPromise = fetch(STATS_FALLBACK_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((e) => {
        fallbackStatsPromise = null;
        throw e;
      });
  }
  return fallbackStatsPromise;
}

/**
 * Fetches poe2 leagues via the Next.js server action, falling back to the
 * browser extension when the server is blocked by Cloudflare (e.g. HTTP 403 on
 * datacenter IPs).
 */
export async function getPoe2Leagues() {
  const serverRes = await fetchPoe2Leagues();
  if (serverRes && serverRes.ok) return serverRes;

  const extRes = await requestViaExtension('FETCH_POE2_LEAGUES');
  if (extRes && extRes.ok) return extRes;

  return { ok: false, reason: (serverRes && serverRes.reason) || 'Request failed' };
}

/**
 * Resolves stat display texts via the server action, then the browser
 * extension, and finally the bundled `public/poe/poe2-stats.json` snapshot.
 */
export async function getStatTexts(ids) {
  const wanted = [
    ...new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === 'string' && id)),
  ];
  if (wanted.length === 0) return { ok: true, texts: {} };

  const serverRes = await fetchStatTexts(wanted);
  if (serverRes && serverRes.ok) return serverRes;

  const extRes = await requestViaExtension('FETCH_POE2_STAT_TEXTS', { ids: wanted });
  if (extRes && extRes.ok) return extRes;

  try {
    const map = await loadFallbackStats();
    const texts = {};
    for (const id of wanted) {
      if (map[id]) texts[id] = map[id];
    }
    return { ok: true, texts, fallback: true };
  } catch (e) {
    return {
      ok: false,
      reason: (serverRes && serverRes.reason) || e.message || 'Request failed',
      texts: {},
    };
  }
}
