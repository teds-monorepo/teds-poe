'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { copyText, openWithExtensions } from './Snippet';
import { buildTradeSearchSnippet } from '@/lib/poe';
import {
  TABLET_MAX_REGEX_LENGTH,
  TABLET_TYPES,
  buildTabletRegex,
  buildTabletTradePayload,
} from '@/lib/tablets';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

function ModRow({ mod, checked, badgeLabel, onToggle }) {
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
          {badgeLabel ? (
            <span className="text-[10px] px-1.5 py-0.2 rounded border bg-accent3/15 border-accent3/35 text-accent3 font-medium">
              {badgeLabel}
            </span>
          ) : null}
        </div>
      </div>
      <code className="flex-shrink-0 font-mono text-[11px] px-1.5 py-0.5 rounded bg-panel2 border border-border text-accent">
        {mod.regex}
      </code>
    </label>
  );
}

function ModColumn({ title, mods, selectedIds, tabletLabel, onToggle }) {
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
            badgeLabel={mod.specific ? tabletLabel : null}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}

export default function TabletPanel({ league }) {
  const [activeTabletId, setActiveTabletId] = useState(TABLET_TYPES[0].id);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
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

  const activeTablet =
    TABLET_TYPES.find((t) => t.id === activeTabletId) || TABLET_TYPES[0];

  const allModsById = useMemo(() => {
    const map = new Map();
    for (const tablet of TABLET_TYPES) {
      for (const mod of [...tablet.prefixes, ...tablet.suffixes]) {
        if (!map.has(mod.id)) map.set(mod.id, mod);
      }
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

  const combinedRegex = useMemo(() => buildTabletRegex(selectedMods), [selectedMods]);
  const overLimit = combinedRegex.length > TABLET_MAX_REGEX_LENGTH;
  const tradePayload = useMemo(
    () => buildTabletTradePayload(activeTablet, selectedIds),
    [activeTablet, selectedIds]
  );

  const tabletCheckedCounts = useMemo(() => {
    const counts = {};
    for (const tablet of TABLET_TYPES) {
      const mods = [...tablet.prefixes, ...tablet.suffixes];
      counts[tablet.id] = mods.filter((m) => selectedIds.has(m.id)).length;
    }
    return counts;
  }, [selectedIds]);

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
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3 border-b border-border">
        {TABLET_TYPES.map((tablet) => {
          const active = tablet.id === activeTablet.id;
          const picked = tabletCheckedCounts[tablet.id] || 0;
          return (
            <button
              key={tablet.id}
              type="button"
              onClick={() => setActiveTabletId(tablet.id)}
              className={`px-3 py-1.5 rounded-lg border text-[12.5px] flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-accent/[0.14] border-accent/30 text-text font-medium'
                  : 'border-transparent text-muted hover:text-text hover:bg-panel2'
              }`}
            >
              <span>{tablet.label}</span>
              {picked > 0 ? (
                <span className="text-[10.5px] px-1.5 py-0.2 rounded bg-accent/20 text-accent font-semibold">
                  {picked}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="bg-panel2 border border-border rounded-xl p-3 mb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-semibold text-text">Combined Regex</span>
            <span className="text-muted">
              {selectedMods.length} modifier{selectedMods.length === 1 ? '' : 's'}
            </span>
            <span className={overLimit ? 'text-red-400 font-medium' : 'text-muted'}>
              {combinedRegex.length} / {TABLET_MAX_REGEX_LENGTH}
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
              title={`Copy trade search snippet for ${activeTablet.fullName}`}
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
              title={`Open ${activeTablet.fullName} trade search on ${league}`}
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

      <div className="text-[12.5px] text-muted mb-2.5">
        <span className="text-text font-medium">{activeTablet.fullName}</span> —{' '}
        {activeTablet.prefixes.length} prefixes, {activeTablet.suffixes.length} suffixes
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        <ModColumn
          title="Prefix"
          mods={activeTablet.prefixes}
          selectedIds={selectedIds}
          tabletLabel={activeTablet.label}
          onToggle={toggleMod}
        />
        <ModColumn
          title="Suffix"
          mods={activeTablet.suffixes}
          selectedIds={selectedIds}
          tabletLabel={activeTablet.label}
          onToggle={toggleMod}
        />
      </div>
    </>
  );
}
