'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import NumberField from '@/components/NumberField';
import { EmptyState } from '@/components/EmptyState';
import { copyText, openWithExtensions } from './Snippet';
import { downloadBlob } from '@/lib/zip';
import {
  ENCHANT_NOTABLES_FILE,
  ENCHANT_NOTABLES_URL,
  buildPayloadMap,
  buildTradeSearchSnippet,
  extractStatFilters,
  mergeEnchantNotables,
  parseBundledPayloads,
  parseStatBound,
  statFilterFallbackText,
} from '@/lib/poe';
import { getStatTexts } from '@/lib/poeClientApi';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

function NotableGroupRow({ entry, checked, open, statTexts, onToggle, onToggleOpen }) {
  const filters = useMemo(() => extractStatFilters(entry.payload), [entry.payload]);

  return (
    <div
      className={`bg-panel2 border rounded-xl px-3 py-2 ${
        checked ? 'border-accent/50' : 'border-border'
      }`}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="checkbox"
          checked={checked}
          title={checked ? 'Remove from count group' : 'Include in count group'}
          onChange={() => onToggle(entry.name)}
          className="flex-shrink-0 accent-accent"
        />
        <button
          type="button"
          onClick={() => onToggleOpen(entry.name)}
          aria-expanded={open}
          title={open ? 'Hide notables' : 'Show notables'}
          className="flex-1 min-w-[140px] text-left flex items-center gap-2"
        >
          <span className="text-muted text-[10px] leading-none w-2.5 flex-shrink-0">
            {open ? '▼' : '▶'}
          </span>
          <span className="min-w-0 flex-1 flex items-baseline gap-2">
            <span className="text-[12.5px] font-semibold truncate">{entry.name}</span>
            <span className="text-[11px] text-muted truncate">
              {filters.length} notable{filters.length === 1 ? '' : 's'}
            </span>
          </span>
        </button>
      </div>

      {open ? (
        <div className="mt-2.5 bg-bg border border-border rounded-lg px-2.5 py-2 max-h-[260px] overflow-y-auto">
          <div className="flex flex-col gap-1">
            {filters.map((filter) => {
              const text = statTexts[filter.id] || statFilterFallbackText(filter.id);
              return (
                <div
                  key={`${filter.groupIndex}.${filter.filterIndex}`}
                  className="text-[12px] text-text truncate"
                  title={text}
                >
                  {text}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function EnchantNotablePanel({ league }) {
  const [entries, setEntries] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [statTexts, setStatTexts] = useState({});
  const [selected, setSelected] = useState(() => new Set());
  const [openNames, setOpenNames] = useState(() => new Set());
  const [tab, setTab] = useState('select');
  const [countMin, setCountMin] = useState(1);
  const [countMax, setCountMax] = useState(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const requested = useRef(new Set());

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    let cancelled = false;
    fetch(ENCHANT_NOTABLES_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setEntries(parseBundledPayloads(data));
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e.message || 'Could not read the enchant notables file.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = entries || [];
  const loading = entries === null && !loadError;

  // Resolve notable names lazily as groups are expanded so opening the tab does
  // not request all 960 stat texts up front.
  useEffect(() => {
    if (openNames.size === 0 || groups.length === 0) return;

    const ids = [
      ...new Set(
        groups
          .filter((e) => openNames.has(e.name))
          .flatMap((e) => extractStatFilters(e.payload).map((f) => f.id))
      ),
    ];
    const wanted = ids.filter((id) => !requested.current.has(id));
    if (wanted.length === 0) return;

    for (const id of wanted) requested.current.add(id);
    getStatTexts(wanted).then((res) => {
      if (res.ok) setStatTexts((prev) => ({ ...prev, ...res.texts }));
      else for (const id of wanted) requested.current.delete(id);
    });
  }, [groups, openNames]);

  const chosen = useMemo(() => groups.filter((e) => selected.has(e.name)), [groups, selected]);
  const merged = useMemo(
    () => mergeEnchantNotables(chosen, { min: countMin, max: countMax }),
    [chosen, countMin, countMax]
  );
  const chosenNames = chosen.map((e) => e.name).join(' + ');
  const mergedCount = merged ? merged.query.stats[0].filters.length : 0;

  function toggle(name) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function toggleOpen(name) {
    setOpenNames((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function exportFile() {
    const data = buildPayloadMap(groups);
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      ENCHANT_NOTABLES_FILE
    );
  }

  async function copySnippet() {
    if (!merged) return;
    if (await copyText(buildTradeSearchSnippet({ payload: merged, league }))) {
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }
  }

  function openInExtension() {
    if (!merged) return;
    openWithExtensions(buildTradeSearchSnippet({ payload: merged, league }));
  }

  const tabs = [
    { id: 'select', label: 'Select' },
    { id: 'result', label: selected.size > 0 ? `Result (${selected.size})` : 'Result' },
  ];

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3 border-b border-border">
        {tabs.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border ${
                active
                  ? 'bg-accent/[0.14] border-accent/30 text-text'
                  : 'border-transparent text-muted hover:text-text hover:bg-panel2'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'select' ? (
        <>
          <div className="flex justify-between items-center gap-3 flex-wrap mb-2.5">
            <div className="text-[12.5px] text-muted">
              {loading ? (
                'Loading notable groups…'
              ) : (
                <>
                  {groups.length} group{groups.length === 1 ? '' : 's'} — tick groups to combine
                  into 1 Count node, searching{' '}
                  <span className="text-text font-medium">{league}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={exportFile} disabled={groups.length === 0} className={ghostBtn}>
                Export .json
              </button>
              {selected.size > 0 ? (
                <button onClick={() => setSelected(new Set())} className={ghostBtn}>
                  Clear ({selected.size})
                </button>
              ) : null}
            </div>
          </div>

          {loadError ? (
            <div className="text-[11.5px] text-red-400 mb-2.5">
              Could not load {ENCHANT_NOTABLES_URL} — {loadError}
            </div>
          ) : null}

          {loading ? (
            <div className="text-[12.5px] text-muted mt-2.5">Loading…</div>
          ) : groups.length === 0 ? (
            <EmptyState text={`No groups in ${ENCHANT_NOTABLES_FILE}.`} />
          ) : (
            <div className="flex flex-col gap-2">
              {groups.map((entry) => (
                <NotableGroupRow
                  key={entry.name}
                  entry={entry}
                  checked={selected.has(entry.name)}
                  open={openNames.has(entry.name)}
                  statTexts={statTexts}
                  onToggle={toggle}
                  onToggleOpen={toggleOpen}
                />
              ))}
            </div>
          )}
        </>
      ) : merged ? (
        <div className="bg-panel2 border border-accent/40 rounded-xl px-3 py-3">
          <div className="flex items-center gap-3 flex-wrap mb-2.5">
            <div
              className="flex-1 min-w-[160px] text-[12.5px] text-muted truncate"
              title={chosenNames}
            >
              Combined <span className="text-text">{chosenNames}</span> — {mergedCount} notable
              {mergedCount === 1 ? '' : 's'} in 1 Count node
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-[11px] uppercase tracking-wide text-muted font-semibold">
                Count
              </span>
              <NumberField
                value={countMin}
                placeholder="min"
                className="w-16"
                onCommit={(text) => setCountMin(parseStatBound(text))}
              />
              <span className="text-muted text-[11px]">–</span>
              <NumberField
                value={countMax}
                placeholder="max"
                className="w-16"
                onCommit={(text) => setCountMax(parseStatBound(text))}
              />
            </div>
            <button
              onClick={copySnippet}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-[12.5px] ${
                copied
                  ? 'bg-transparent border border-accent2/40 text-accent2'
                  : 'bg-transparent border border-border text-muted hover:text-text'
              }`}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={openInExtension}
              className="flex-shrink-0 bg-accent text-white font-medium px-3 py-1.5 rounded-lg text-[12.5px]"
            >
              Open With Extensions
            </button>
          </div>
          <pre className="bg-bg border border-border rounded-lg p-3 text-[12px] font-mono text-muted whitespace-pre-wrap break-all max-h-[480px] overflow-y-auto">
            {JSON.stringify(merged, null, 2)}
          </pre>
        </div>
      ) : (
        <EmptyState text="Select at least one group in the Select tab to see the combined result." />
      )}
    </>
  );
}
