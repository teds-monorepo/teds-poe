'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { copyText, openWithExtensions } from './Snippet';
import { buildTradeSearchSnippet } from '@/lib/poe';
import {
  WAYSTONE_MAP_FILTERS,
  WAYSTONE_MAX_REGEX_LENGTH,
  WAYSTONE_PREFIXES,
  WAYSTONE_SUFFIXES,
  buildWaystoneRegex,
  buildWaystoneTradePayload,
} from '@/lib/waystones';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

const boundInput =
  'w-14 bg-panel2 border border-border text-text px-1.5 py-1 rounded-md text-[12px] font-mono text-center placeholder:font-sans placeholder:text-muted/60 focus:outline-none focus:border-accent';

function ModRow({ mod, checked, onToggle }) {
  return (
    <label
      className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 cursor-pointer transition-colors select-none ${
        checked
          ? 'bg-accent/[0.12] border-accent/45 text-text'
          : 'bg-bg border-border/80 text-text hover:border-accent/40'
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onToggle(mod.id)}
        className="accent-accent mt-0.5 flex-shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] leading-snug text-text">{mod.desc}</div>
        <div className="flex items-center gap-1.5 flex-wrap mt-1">
          <span className="text-[11px] text-muted">{mod.name}</span>
          {(mod.rewards || []).map((reward) => (
            <span
              key={reward}
              className="text-[10px] px-1.5 py-0.2 rounded border bg-accent2/10 border-accent2/30 text-accent2 font-medium"
            >
              {reward}
            </span>
          ))}
        </div>
      </div>
      <code className="flex-shrink-0 font-mono text-[11px] px-1.5 py-0.5 rounded bg-panel2 border border-border text-accent">
        {mod.regex}
      </code>
    </label>
  );
}

function ModColumn({ title, mods, selectedIds, onToggle }) {
  const checkedCount = mods.filter((m) => selectedIds.has(m.id)).length;

  return (
    <div className="bg-panel2 border border-border rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-text">{title}</span>
          <span className="text-[11px] text-muted">{mods.length}</span>
        </div>
        {checkedCount > 0 ? (
          <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-semibold">
            {checkedCount} selected
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        {mods.map((mod) => (
          <ModRow
            key={mod.id}
            mod={mod}
            checked={selectedIds.has(mod.id)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}

export default function WaystonePanel({ league }) {
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [mapFilters, setMapFilters] = useState({});
  const [copiedRegex, setCopiedRegex] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const regexTimer = useRef(null);
  const snippetTimer = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(regexTimer.current);
      clearTimeout(snippetTimer.current);
    },
    []
  );

  const allModsById = useMemo(() => {
    const map = new Map();
    for (const mod of [...WAYSTONE_PREFIXES, ...WAYSTONE_SUFFIXES]) {
      if (!map.has(mod.id)) map.set(mod.id, mod);
    }
    return map;
  }, []);

  const selectedMods = useMemo(() => {
    const list = [];
    for (const id of selectedIds) {
      const mod = allModsById.get(id);
      if (mod) list.push(mod);
    }
    return list;
  }, [allModsById, selectedIds]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    for (const def of WAYSTONE_MAP_FILTERS) {
      const entry = mapFilters[def.id];
      if (entry && (entry.min !== '' && entry.min != null || entry.max !== '' && entry.max != null)) {
        count++;
      }
    }
    return count;
  }, [mapFilters]);

  const combinedRegex = useMemo(
    () => buildWaystoneRegex(selectedMods, mapFilters),
    [selectedMods, mapFilters]
  );
  const overLimit = combinedRegex.length > WAYSTONE_MAX_REGEX_LENGTH;
  const tradePayload = useMemo(
    () => buildWaystoneTradePayload(selectedIds, mapFilters),
    [selectedIds, mapFilters]
  );

  function updateMapFilter(id, bound, value) {
    setMapFilters((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [bound]: value },
    }));
  }

  function toggleMod(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCopyRegex() {
    if (!combinedRegex) return;
    if (await copyText(combinedRegex)) {
      clearTimeout(regexTimer.current);
      setCopiedRegex(true);
      regexTimer.current = setTimeout(() => setCopiedRegex(false), 1500);
    }
  }

  async function handleCopySnippet() {
    if (!tradePayload) return;
    if (await copyText(buildTradeSearchSnippet({ payload: tradePayload, league }))) {
      clearTimeout(snippetTimer.current);
      setCopiedSnippet(true);
      snippetTimer.current = setTimeout(() => setCopiedSnippet(false), 1500);
    }
  }

  function handleOpenInExtension() {
    if (!tradePayload) return;
    openWithExtensions(buildTradeSearchSnippet({ payload: tradePayload, league }));
  }

  return (
    <>
      <div className="bg-panel2 border border-border rounded-xl p-3 mb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-semibold text-text">Combined Regex</span>
            <span className="text-muted">
              {selectedMods.length} modifier{selectedMods.length === 1 ? '' : 's'}
            </span>
            <span className={overLimit ? 'text-red-400 font-medium' : 'text-muted'}>
              {combinedRegex.length} / {WAYSTONE_MAX_REGEX_LENGTH}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedIds.size > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className={ghostBtn}
              >
                Clear ({selectedIds.size})
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleCopyRegex}
              disabled={!combinedRegex}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40 ${
                copiedRegex
                  ? 'bg-transparent border border-accent2/40 text-accent2'
                  : 'bg-transparent border border-border text-muted hover:text-text'
              }`}
            >
              {copiedRegex ? 'Copied Regex' : 'Copy Regex'}
            </button>
            <button
              type="button"
              onClick={handleCopySnippet}
              disabled={!tradePayload}
              title="Copy trade search snippet for Waystone"
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40 ${
                copiedSnippet
                  ? 'bg-transparent border border-accent2/40 text-accent2'
                  : 'bg-transparent border border-border text-muted hover:text-text'
              }`}
            >
              {copiedSnippet ? 'Copied Trade' : 'Copy Trade'}
            </button>
            <button
              type="button"
              onClick={handleOpenInExtension}
              disabled={!tradePayload}
              title={`Open Waystone trade search on ${league}`}
              className="flex-shrink-0 bg-accent text-white font-medium px-3 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40"
            >
              Open With Extensions
            </button>
          </div>
        </div>

        <div className="bg-bg border border-border rounded-lg px-3 py-2 font-mono text-[12.5px] break-all min-h-[38px] flex items-center">
          {combinedRegex ? (
            <span className="text-text select-all">{combinedRegex}</span>
          ) : (
            <span className="text-muted font-sans text-[12px]">
              Check prefixes or suffixes below to generate a stash regex.
            </span>
          )}
        </div>
      </div>

      <div className="bg-panel2 border border-border rounded-xl p-3 mb-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-semibold text-text">Waystone Filters</span>
            {activeFilterCount > 0 ? (
              <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-semibold">
                {activeFilterCount} active
              </span>
            ) : (
              <span className="text-muted text-[12px]">Regex &amp; trade search filters</span>
            )}
          </div>
          {activeFilterCount > 0 ? (
            <button type="button" onClick={() => setMapFilters({})} className={ghostBtn}>
              Reset Filters
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
          {WAYSTONE_MAP_FILTERS.map((def) => {
            const entry = mapFilters[def.id] || {};
            const active =
              (entry.min !== '' && entry.min != null) ||
              (entry.max !== '' && entry.max != null);
            return (
              <div
                key={def.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  active
                    ? 'bg-accent/[0.08] border-accent/45'
                    : 'bg-bg border-border/80'
                }`}
              >
                <span className="text-[12px] text-text truncate">
                  {def.label}
                  {def.unit ? <span className="text-muted ml-0.5">({def.unit})</span> : null}
                </span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="min"
                    value={entry.min ?? ''}
                    onChange={(e) => updateMapFilter(def.id, 'min', e.target.value)}
                    className={boundInput}
                  />
                  <span className="text-muted text-[11px]">–</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="max"
                    value={entry.max ?? ''}
                    onChange={(e) => updateMapFilter(def.id, 'max', e.target.value)}
                    className={boundInput}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="text-[12.5px] text-muted mb-2.5">
        <span className="text-text font-medium">Waystone</span> —{' '}
        {WAYSTONE_PREFIXES.length} prefixes, {WAYSTONE_SUFFIXES.length} suffixes
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        <ModColumn
          title="Prefix"
          mods={WAYSTONE_PREFIXES}
          selectedIds={selectedIds}
          onToggle={toggleMod}
        />
        <ModColumn
          title="Suffix"
          mods={WAYSTONE_SUFFIXES}
          selectedIds={selectedIds}
          onToggle={toggleMod}
        />
      </div>
    </>
  );
}
