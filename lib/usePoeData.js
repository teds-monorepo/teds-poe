'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  CYCLE_SHAPES,
  DEFAULT_LEAGUE,
  DEFAULT_TRADE_GROUP,
  EXCHANGE_COST_URL,
  PAYLOADS_URL,
  normalizeTradeGroup,
  parseBundledTradePayloads,
  parseExchangeCosts,
} from './poe.js';

const DB_KEY = 'teds-poe-data';
const POE_SEED_KEY = 'teds-poe-seeded';
const EXCHANGE_SEED_KEY = 'teds-poe-exchange-seeded';
const GENERAL_CLEANUP_KEY = 'teds-poe-general-cleared-v1';
const TABLET_CLEANUP_KEY = 'teds-poe-tablet-cleared-v1';

function cryptoId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function todayStr() {
  return new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function emptyDB() {
  return {
    tradeConfigs: [],
    makerGroups: [],
    exchangeCosts: [],
    duoGroups: [],
    tripleGroups: [],
    socketFavorites: [],
    expeditionRunes: [],
    poeLeague: DEFAULT_LEAGUE,
  };
}

/**
 * Add / edit / remove for one of the Exchange cycle collections. Both tabs keep
 * the same shape of row — a few item names, the rate between each pair, and the
 * amount to invest — so one machine builds both, driven by the tab's entry in
 * `CYCLE_SHAPES`.
 */
function cycleCrud(db, persist, shape) {
  const { collection, itemFields } = shape;

  return {
    add(values) {
      const group = { id: cryptoId() };
      for (const field of itemFields) {
        if (!values[field]) return null;
        group[field] = values[field];
      }
      for (const field of shape.rateFields) {
        group[field] = values[field] != null ? values[field] : null;
      }
      for (const field of shape.amountFields) {
        group[field] = Number.isFinite(values[field]) ? values[field] : null;
      }

      persist({ ...db, [collection]: [...(db[collection] || []), group] });
      return group;
    },

    update(id, patch) {
      let updated = null;
      const list = (db[collection] || []).map((group) => {
        if (group.id !== id) return group;
        updated = { ...group, ...patch };
        return updated;
      });
      if (!updated) return null;

      persist({ ...db, [collection]: list });
      return updated;
    },

    remove(id) {
      persist({ ...db, [collection]: (db[collection] || []).filter((g) => g.id !== id) });
    },
  };
}

/**
 * Gives every entry a fresh id, keeping the ones the data already had unless
 * they are missing or collide inside the batch, so the list stays keyable.
 */
function withFreshIds(list) {
  const seen = new Set();
  return (list || []).map((entry) => {
    const id = entry.id && !seen.has(entry.id) ? entry.id : cryptoId();
    seen.add(id);
    return { ...entry, id };
  });
}

function loadDB() {
  if (typeof window === 'undefined') return emptyDB();
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) return { ...emptyDB(), ...JSON.parse(raw) };
  } catch (e) {
    /* ignore corrupt data */
  }
  return emptyDB();
}

/**
 * A copy of `db` with the bundled configs appended, skipping any name already
 * saved so a seed never overwrites a config the user has edited. Returns null
 * when there is nothing to add, which is what leaves storage untouched.
 */
function addBundledConfigs(db, incoming) {
  const have = new Set((db.tradeConfigs || []).map((c) => c.name));
  const added = (incoming || [])
    .filter((c) => c && c.name && c.payload && !have.has(c.name))
    .map((c) => ({
      id: cryptoId(),
      name: c.name,
      group: normalizeTradeGroup(c.group),
      payload: c.payload,
      date: todayStr(),
    }));

  if (added.length === 0) return null;
  return { ...db, tradeConfigs: [...(db.tradeConfigs || []), ...added] };
}

/**
 * Same one-time seed for the bundled Exchange cost list
 * (`poe2-exchange-cost.json`): append the items whose names aren't saved yet and
 * leave the rest alone, or null when there is nothing to add.
 */
function addBundledExchangeCosts(db, incoming) {
  const have = new Set((db.exchangeCosts || []).map((c) => c.name));
  const added = (incoming || [])
    .filter((c) => c && c.name && !have.has(c.name))
    .map((c) => ({ id: cryptoId(), name: c.name, group: c.group || 'Other', cost: c.cost }));

  if (added.length === 0) return null;
  return { ...db, exchangeCosts: [...(db.exchangeCosts || []), ...added] };
}

/**
 * Data layer for the POE Tools data.
 *
 * Backed by localStorage so the app works with zero setup. To scale this later,
 * swap loadDB/persist for calls to API routes — the shape returned by this hook
 * can stay the same, so components using it won't need to change.
 */
export function usePoeData() {
  const [db, setDb] = useState(emptyDB());
  const [ready, setReady] = useState(false);
  // The bundled payload file as a name → payload map; empty until it arrives,
  // and empty for good if the fetch fails.
  const [bundledPayloads, setBundledPayloads] = useState({});

  const persist = useCallback((next) => {
    setDb(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DB_KEY, JSON.stringify(next));
    }
  }, []);

  useEffect(() => {
    let initial = loadDB();
    if (typeof window !== 'undefined' && !window.localStorage.getItem(GENERAL_CLEANUP_KEY)) {
      const kept = (initial.tradeConfigs || []).filter(
        (c) => normalizeTradeGroup(c.group) !== DEFAULT_TRADE_GROUP
      );
      if (kept.length !== (initial.tradeConfigs || []).length) {
        initial = { ...initial, tradeConfigs: kept };
        window.localStorage.setItem(DB_KEY, JSON.stringify(initial));
      }
      window.localStorage.setItem(GENERAL_CLEANUP_KEY, '1');
    }
    if (typeof window !== 'undefined' && !window.localStorage.getItem(TABLET_CLEANUP_KEY)) {
      const kept = (initial.tradeConfigs || []).filter((c) => c.group !== 'Tablet');
      if (kept.length !== (initial.tradeConfigs || []).length) {
        initial = { ...initial, tradeConfigs: kept };
        window.localStorage.setItem(DB_KEY, JSON.stringify(initial));
      }
      window.localStorage.setItem(TABLET_CLEANUP_KEY, '1');
    }
    setDb(initial);
    setReady(true);
  }, []);

  /**
   * Reads the bundled trade searches (`poe2-payloads.json`) and seeds them into
   * storage once per browser. Drop more into the file to extend it; a browser
   * that has already seeded keeps its stored copy and skips names it already
   * has. The read happens on every load rather than only the first, because the
   * Trade tab needs the file to tell a seeded config from one the user has
   * changed — only the write is gated by the flag. The flag is set only on
   * success, so a failed fetch — offline, or a bad file — is retried on the
   * next load instead of being stranded, and the seed re-reads storage before
   * writing so it can't clobber a change made while the fetch was in flight.
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    fetch(PAYLOADS_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const incoming = parseBundledTradePayloads(data);

        // The file itself is exposed, not just the seed: the Trade tab tells a
        // config you changed from an untouched bundled copy by comparing it to
        // this, so it has to be read on every load, not only the first.
        setBundledPayloads(
          Object.fromEntries(
            incoming.map((config) => [
              config.name,
              { payload: config.payload, group: config.group },
            ])
          )
        );

        if (window.localStorage.getItem(POE_SEED_KEY)) return;
        const next = addBundledConfigs(loadDB(), incoming);
        if (next) persist(next);
        window.localStorage.setItem(POE_SEED_KEY, '1');
      })
      .catch(() => {
        /* leave the flag unset so a later load retries the seed */
      });

    return () => {
      cancelled = true;
    };
  }, [persist]);

  /**
   * Seeds the bundled Exchange cost list the same way, under its own flag.
   * Unlike the payload file this one is not kept in state — the Exchange Cost
   * tab lets every row be edited or deleted, so there is no bundled/own split to
   * draw. As above, the flag is set only on success so a failed fetch retries.
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    fetch(EXCHANGE_COST_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const incoming = parseExchangeCosts(data);

        if (window.localStorage.getItem(EXCHANGE_SEED_KEY)) return;
        const next = addBundledExchangeCosts(loadDB(), incoming);
        if (next) persist(next);
        window.localStorage.setItem(EXCHANGE_SEED_KEY, '1');
      })
      .catch(() => {
        /* leave the flag unset so a later load retries the seed */
      });

    return () => {
      cancelled = true;
    };
  }, [persist]);

  const addTradeConfig = useCallback(
    ({ name, payload, group }) => {
      if (!name || !name.trim() || !payload) return;
      const config = {
        id: cryptoId(),
        name: name.trim(),
        group: normalizeTradeGroup(group),
        payload,
        date: todayStr(),
      };
      persist({ ...db, tradeConfigs: [...(db.tradeConfigs || []), config] });
      return config;
    },
    [db, persist]
  );

  const updateTradeConfig = useCallback(
    (id, patch) => {
      let updated = null;
      const normalizedPatch =
        patch && 'group' in patch ? { ...patch, group: normalizeTradeGroup(patch.group) } : patch;
      const tradeConfigs = (db.tradeConfigs || []).map((c) => {
        if (c.id !== id) return c;
        updated = { ...c, ...normalizedPatch };
        return updated;
      });
      if (!updated) return null;
      persist({ ...db, tradeConfigs });
      return updated;
    },
    [db, persist]
  );

  const removeTradeConfig = useCallback(
    (id) => {
      persist({ ...db, tradeConfigs: (db.tradeConfigs || []).filter((c) => c.id !== id) });
    },
    [db, persist]
  );

  const resetTradeSeed = useCallback(async () => {
    if (typeof window === 'undefined') return false;
    try {
      const res = await fetch(PAYLOADS_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const incoming = parseBundledTradePayloads(data);

      setBundledPayloads(
        Object.fromEntries(
          incoming.map((config) => [config.name, { payload: config.payload, group: config.group }])
        )
      );

      const tradeConfigs = incoming.map((c) => ({
        id: cryptoId(),
        name: c.name,
        group: normalizeTradeGroup(c.group),
        payload: c.payload,
        date: todayStr(),
      }));
      persist({ ...loadDB(), tradeConfigs });
      window.localStorage.setItem(POE_SEED_KEY, '1');
      return true;
    } catch {
      return false;
    }
  }, [persist]);

  /**
   * Swaps the whole dataset, as the System tab's import does. Ids the import
   * couldn't supply, or that collide with one already in the batch, get a fresh
   * one so the list stays keyable.
   *
   * An export from before the Maker (or the Exchange) existed carries no
   * `makerGroups` / `exchangeCosts` / `duoGroups` — those arrive as null, and
   * the saved collections are left as they are rather than wiped by restoring
   * an old backup.
   */
  const replacePoeData = useCallback(
    ({
      tradeConfigs,
      poeLeague,
      makerGroups,
      exchangeCosts,
      duoGroups,
      tripleGroups,
      socketFavorites,
    }) => {
      const next = withFreshIds(tradeConfigs).map((c) => ({
        id: c.id,
        name: c.name,
        group: normalizeTradeGroup(c.group),
        date: c.date || todayStr(),
        payload: c.payload,
      }));

      const poeData = { tradeConfigs: next, poeLeague: poeLeague || DEFAULT_LEAGUE };
      if (makerGroups != null) {
        poeData.makerGroups = withFreshIds(makerGroups).map((g) => ({
          id: g.id,
          name: g.name,
          ...(g.group ? { group: g.group } : {}),
          date: g.date || todayStr(),
          payload: g.payload,
        }));
      }
      if (exchangeCosts != null) {
        poeData.exchangeCosts = withFreshIds(exchangeCosts).map((c) => ({
          id: c.id,
          name: c.name,
          group: c.group || 'Other',
          cost: c.cost,
        }));
      }
      for (const shape of Object.values(CYCLE_SHAPES)) {
        const incoming = shape === CYCLE_SHAPES.duo ? duoGroups : tripleGroups;
        if (incoming == null) continue;

        poeData[shape.collection] = withFreshIds(incoming).map((group) => {
          const stored = { id: group.id };
          for (const field of shape.itemFields) stored[field] = group[field];
          for (const field of shape.rateFields) stored[field] = group[field];
          for (const field of shape.amountFields) stored[field] = group[field];
          return stored;
        });
      }
      if (socketFavorites != null) {
        poeData.socketFavorites = socketFavorites;
      }

      persist({ ...db, ...poeData });
      return next.length;
    },
    [db, persist]
  );

  /**
   * A Trade Maker group: a name plus a payload narrowed to the one stat group
   * the Maker imported. Kept apart from `tradeConfigs` because the Maker's list
   * is source material for merging, not a search to run on its own.
   */
  const addMakerGroup = useCallback(
    ({ name, payload, group }) => {
      if (!name || !name.trim() || !payload) return;
      const entry = {
        id: cryptoId(),
        name: name.trim(),
        ...(group ? { group } : {}),
        payload,
        date: todayStr(),
      };
      persist({ ...db, makerGroups: [...(db.makerGroups || []), entry] });
      return entry;
    },
    [db, persist]
  );

  const removeMakerGroup = useCallback(
    (id) => {
      persist({ ...db, makerGroups: (db.makerGroups || []).filter((g) => g.id !== id) });
    },
    [db, persist]
  );

  const setPoeLeague = useCallback(
    (league) => {
      if (!league) return;
      persist({ ...db, poeLeague: league });
    },
    [db, persist]
  );

  const toggleSocketFavorite = useCallback(
    (name) => {
      if (!name) return;
      const current = db.socketFavorites || [];
      const exists = current.includes(name);
      const next = exists ? current.filter((n) => n !== name) : [...current, name];
      persist({ ...db, socketFavorites: next });
    },
    [db, persist]
  );

  const toggleExpeditionRune = useCallback(
    (name) => {
      if (!name) return;
      const current = db.expeditionRunes || [];
      const exists = current.includes(name);
      const next = exists ? current.filter((n) => n !== name) : [...current, name];
      persist({ ...db, expeditionRunes: next });
    },
    [db, persist]
  );

  const clearExpeditionRunes = useCallback(() => {
    if ((db.expeditionRunes || []).length === 0) return;
    persist({ ...db, expeditionRunes: [] });
  }, [db, persist]);

  /**
   * One priced item in the Exchange cost list. Rows are edited in place, so
   * this is only for adding — a rename goes through `updateExchangeCost`.
   */
  const addExchangeCost = useCallback(
    ({ name, cost, group }) => {
      if (!name || !name.trim() || !Number.isFinite(cost)) return;
      const entry = { id: cryptoId(), name: name.trim(), group: group || 'Other', cost };
      persist({ ...db, exchangeCosts: [...(db.exchangeCosts || []), entry] });
      return entry;
    },
    [db, persist]
  );

  /**
   * Edits a cost row in place — its price, or its name. A rename carries every
   * Duo group that named the item along, so a pair isn't left pointing at a name
   * the list no longer has.
   */
  const updateExchangeCost = useCallback(
    (id, patch) => {
      const current = (db.exchangeCosts || []).find((c) => c.id === id);
      if (!current) return null;

      const updated = { ...current, ...patch };
      const next = {
        ...db,
        exchangeCosts: (db.exchangeCosts || []).map((c) => (c.id === id ? updated : c)),
      };

      if (updated.name !== current.name) {
        for (const shape of Object.values(CYCLE_SHAPES)) {
          next[shape.collection] = (db[shape.collection] || []).map((group) => {
            const renamed = { ...group };
            for (const field of shape.itemFields) {
              if (renamed[field] === current.name) renamed[field] = updated.name;
            }
            return renamed;
          });
        }
      }

      persist(next);
      return updated;
    },
    [db, persist]
  );

  const removeExchangeCost = useCallback(
    (id) => {
      persist({ ...db, exchangeCosts: (db.exchangeCosts || []).filter((c) => c.id !== id) });
    },
    [db, persist]
  );

  /**
   * The Exchange cycles. A group is the items picked out of the cost list plus
   * the market rate between each pair; the items are held by name rather than by
   * id so an export reads as the chain it describes, and the card marks a name
   * the cost list no longer has instead of dropping the group. `base` is the
   * card's remaining input — how much of the first item to run through the cycle
   * — and a new group starts with it blank.
   */
  const duoCrud = useMemo(() => cycleCrud(db, persist, CYCLE_SHAPES.duo), [db, persist]);
  const tripleCrud = useMemo(() => cycleCrud(db, persist, CYCLE_SHAPES.triple), [db, persist]);

  return {
    ready,
    tradeConfigs: db.tradeConfigs || [],
    makerGroups: db.makerGroups || [],
    exchangeCosts: db.exchangeCosts || [],
    duoGroups: db.duoGroups || [],
    tripleGroups: db.tripleGroups || [],
    socketFavorites: db.socketFavorites || [],
    expeditionRunes: db.expeditionRunes || [],
    bundledPayloads,
    poeLeague: db.poeLeague || DEFAULT_LEAGUE,
    addTradeConfig,
    updateTradeConfig,
    removeTradeConfig,
    resetTradeSeed,
    addMakerGroup,
    removeMakerGroup,
    addExchangeCost,
    updateExchangeCost,
    removeExchangeCost,
    addDuoGroup: duoCrud.add,
    updateDuoGroup: duoCrud.update,
    removeDuoGroup: duoCrud.remove,
    addTripleGroup: tripleCrud.add,
    updateTripleGroup: tripleCrud.update,
    removeTripleGroup: tripleCrud.remove,
    toggleSocketFavorite,
    toggleExpeditionRune,
    clearExpeditionRunes,
    setPoeLeague,
    replacePoeData,
  };
}
