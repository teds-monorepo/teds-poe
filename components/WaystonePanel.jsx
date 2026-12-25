'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { copyText, openWithExtensions } from './Snippet';
import { buildTradeSearchSnippet } from '@/lib/poe';
import {
  WAYSTONE_CORRUPT_OPTIONS,
  WAYSTONE_MAP_FILTERS,
  WAYSTONE_MAX_REGEX_LENGTH,
  WAYSTONE_MODIFIER_FILTERS,
  WAYSTONE_PREFIXES,
  WAYSTONE_QUICK_REGEX_TIERS,
  WAYSTONE_RARITY_OPTIONS,
  WAYSTONE_SUFFIXES,
  buildWaystoneRegex,
  buildWaystoneTradePayload,
} from '@/lib/waystones';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

const boundInput =
  'w-14 bg-panel2 border border-border text-text px-1.5 py-1 rounded-md text-[12px] font-mono text-center placeholder:font-sans placeholder:text-muted/60 focus:outline-none focus:border-accent';

const filterSelect =
  'bg-panel2 border border-border text-text px-2 py-1 rounded-md text-[12px] focus:outline-none focus:border-accent';

const TIER_TONES = {
  accent4: 'bg-accent4/15 border-accent4/40 text-accent4',
  accent3: 'bg-accent3/15 border-accent3/40 text-accent3',
  accent: 'bg-accent/15 border-accent/35 text-accent',
  accent2: 'bg-accent2/15 border-accent2/35 text-accent2',
};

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

const QUICK_TIER_OPTIONS = [
  { id: 'any', label: 'Any Tier', filter: null },
  { id: 't15+', label: 'T15+', filter: { min: 15 } },
  { id: 't15', label: 'T15', filter: { min: 15, max: 15 } },
  { id: 't16', label: 'T16', filter: { min: 16, max: 16 } },
];

function StarRating({ value, onChange }) {
  return (
    <div
      className="inline-flex items-center gap-0.5 flex-shrink-0"
      title={`Profit rating: ${value}/5 (click active star to set 0)`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star === value ? 0 : star)}
            aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
            className={`text-[12px] leading-none transition-colors ${
              filled ? 'text-accent4' : 'text-muted/35 hover:text-accent4/70'
            }`}
          >
            {filled ? '★' : '☆'}
          </button>
        );
      })}
    </div>
  );
}

function QuickRegexTab({ league, ratings, onRate, onLoadPreset }) {
  const [tierOpt, setTierOpt] = useState('t15+');
  const [corruptOpt, setCorruptOpt] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const tierEntry = QUICK_TIER_OPTIONS.find((o) => o.id === tierOpt) || QUICK_TIER_OPTIONS[0];

  function resolveFilters(baseFilters) {
    const merged = { ...baseFilters };
    if (tierEntry.filter) merged.map_tier = tierEntry.filter;
    if (corruptOpt) merged.corrupted = corruptOpt;
    return merged;
  }

  async function handleCopy(id, regex) {
    if (!regex) return;
    if (await copyText(regex)) {
      clearTimeout(timer.current);
      setCopiedId(id);
      timer.current = setTimeout(() => setCopiedId(null), 1500);
    }
  }

  function handleOpenTrade(filters) {
    const payload = buildWaystoneTradePayload(new Set(), filters);
    if (!payload) return;
    openWithExtensions(buildTradeSearchSnippet({ payload, league }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap bg-panel2 border border-border rounded-xl px-3 py-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11.5px] text-muted mr-1">Tier:</span>
          {QUICK_TIER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTierOpt(opt.id)}
              className={`px-2 py-1 rounded-md text-[12px] border transition-colors ${
                tierOpt === opt.id
                  ? 'bg-accent/[0.14] border-accent/35 text-text font-medium'
                  : 'border-transparent text-muted hover:text-text hover:bg-bg'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11.5px] text-muted mr-1">Corrupt:</span>
          {WAYSTONE_CORRUPT_OPTIONS.map((opt) => (
            <button
              key={opt.value || 'any'}
              type="button"
              onClick={() => setCorruptOpt(opt.value)}
              className={`px-2 py-1 rounded-md text-[12px] border transition-colors ${
                corruptOpt === opt.value
                  ? 'bg-accent4/[0.16] border-accent4/40 text-text font-medium'
                  : 'border-transparent text-muted hover:text-text hover:bg-bg'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 items-start">
        {WAYSTONE_QUICK_REGEX_TIERS.map((group) => (
          <div key={group.id} className="bg-panel2 border border-border rounded-xl p-3">
            <div className="flex items-center gap-2 pb-2 mb-2 border-b border-border">
              <span
                className={`text-[11px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-md border ${
                  TIER_TONES[group.tone] || TIER_TONES.accent
                }`}
              >
                {group.label}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {group.presets.map((preset) => {
                const filters = resolveFilters(preset.filters);
                const regex = buildWaystoneRegex([], filters);
                const copied = copiedId === preset.id;
                const stars =
                  ratings && preset.id in ratings ? ratings[preset.id] : (preset.stars ?? 0);
                return (
                  <div
                    key={preset.id}
                    className="flex items-center gap-2 bg-bg border border-border/80 rounded-lg px-2.5 py-1.5"
                  >
                    <StarRating
                      value={stars}
                      onChange={(next) => onRate && onRate(preset.id, next)}
                    />
                    <span className="text-[12px] font-medium text-text whitespace-nowrap flex-shrink-0">
                      {preset.label}
                    </span>
                    <code
                      title={regex}
                      className="flex-1 min-w-0 font-mono text-[11px] text-muted truncate select-all"
                    >
                      {regex}
                    </code>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(preset.id, regex)}
                        className={`px-2 py-0.5 rounded-md text-[11.5px] border transition-colors ${
                          copied
                            ? 'bg-accent2/10 border-accent2/40 text-accent2'
                            : 'bg-transparent border-border text-muted hover:text-text'
                        }`}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadPreset({ filters })}
                        className="bg-transparent border border-border text-muted hover:text-text px-2 py-0.5 rounded-md text-[11.5px]"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenTrade(filters)}
                        title={`Search on ${league}`}
                        className="bg-accent/15 border border-accent/35 text-accent hover:bg-accent/25 px-2 py-0.5 rounded-md text-[11.5px] font-medium"
                      >
                        Trade
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WaystonePanel({ league, ratings, onRate }) {
  const [tab, setTab] = useState('builder');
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
    if (mapFilters.rarity) count++;
    if (mapFilters.corrupted) count++;
    for (const def of [...WAYSTONE_MAP_FILTERS, ...WAYSTONE_MODIFIER_FILTERS]) {
      const entry = mapFilters[def.id];
      if (
        entry &&
        ((entry.min !== '' && entry.min != null) || (entry.max !== '' && entry.max != null))
      ) {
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

  function updateEnumFilter(id, value) {
    setMapFilters((prev) => ({
      ...prev,
      [id]: value,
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

  function loadPreset(preset) {
    setSelectedIds(new Set());
    setMapFilters(JSON.parse(JSON.stringify(preset.filters || {})));
    setTab('builder');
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

  const tabs = [
    { id: 'builder', label: 'Waystone' },
    { id: 'quick', label: 'Quick Regex', tone: 'accent4' },
  ];

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3.5 border-b border-border">
        {tabs.map((t) => {
          const active = t.id === tab;
          const activeCls =
            t.tone === 'accent4'
              ? 'bg-accent4/[0.16] border-accent4/40 text-text font-medium'
              : 'bg-accent/[0.14] border-accent/30 text-text font-medium';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors ${
                active ? activeCls : 'border-transparent text-muted hover:text-text hover:bg-panel2'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'quick' ? (
        <QuickRegexTab
          league={league}
          ratings={ratings}
          onRate={onRate}
          onLoadPreset={loadPreset}
        />
      ) : (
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
              <div
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  mapFilters.rarity ? 'bg-accent/[0.08] border-accent/45' : 'bg-bg border-border/80'
                }`}
              >
                <span className="text-[12px] text-text truncate">Rarity</span>
                <select
                  value={mapFilters.rarity || ''}
                  onChange={(e) => updateEnumFilter('rarity', e.target.value)}
                  className={filterSelect}
                >
                  {WAYSTONE_RARITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  mapFilters.corrupted
                    ? 'bg-accent/[0.08] border-accent/45'
                    : 'bg-bg border-border/80'
                }`}
              >
                <span className="text-[12px] text-text truncate">Corrupt</span>
                <select
                  value={mapFilters.corrupted || ''}
                  onChange={(e) => updateEnumFilter('corrupted', e.target.value)}
                  className={filterSelect}
                >
                  {WAYSTONE_CORRUPT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {WAYSTONE_MAP_FILTERS.map((def) => {
                const entry = mapFilters[def.id] || {};
                const active =
                  (entry.min !== '' && entry.min != null) ||
                  (entry.max !== '' && entry.max != null);
                return (
                  <div
                    key={def.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      active ? 'bg-accent/[0.08] border-accent/45' : 'bg-bg border-border/80'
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

              {WAYSTONE_MODIFIER_FILTERS.map((def) => {
                const entry = mapFilters[def.id] || {};
                const active =
                  (entry.min !== '' && entry.min != null) ||
                  (entry.max !== '' && entry.max != null);
                return (
                  <div
                    key={def.id}
                    title="Applied to Trade Search payload"
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      active ? 'bg-accent/[0.08] border-accent/45' : 'bg-bg border-border/80'
                    }`}
                  >
                    <span className="text-[12px] text-text truncate">
                      {def.label}
                      <span className="text-[10px] text-muted ml-1">(trade)</span>
                    </span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <input
                        type="number"
                        inputMode="numeric"
                        placeholder="min"
                        value={entry.min ?? ''}
                        onChange={(e) => updateMapFilter(def.id, 'min', e.target.value)}
                        className={boundInput}
                      />
                      <span className="text-muted text-[11px]">–</span>
                      <input
                        type="number"
                        inputMode="numeric"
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
      )}
    </>
  );
}
