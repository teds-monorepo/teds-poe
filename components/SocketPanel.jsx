'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import SnippetModal, { copyText, openWithExtensions } from './Snippet';
import { downloadBlob } from '@/lib/zip';
import {
  SOCKETS_FILE,
  SOCKETS_URL,
  buildSocketPayload,
  buildSocketsExport,
  buildTradeSearchSnippet,
  formatSocketLabel,
  parseBundledSockets,
} from '@/lib/poe';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

function SocketCard({
  item,
  selectedKeys,
  favorited,
  showGroup,
  onToggleItem,
  onToggleSlot,
  onToggleFavorite,
  onQuickSearchSlots,
}) {
  const checkedCount = item.slots.filter((s) => selectedKeys.has(s.key)).length;
  const allChecked = checkedCount === item.slots.length;
  const someChecked = checkedCount > 0;

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-colors flex flex-col gap-1.5 ${
        someChecked ? 'bg-accent/[0.08] border-accent/50' : 'bg-panel2 border-border'
      }`}
    >
      <div className="flex items-start justify-between gap-1.5">
        <button
          type="button"
          onClick={() => onToggleItem(item)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          <input
            type="checkbox"
            checked={allChecked}
            readOnly
            className="flex-shrink-0 accent-accent pointer-events-none"
          />
          <span className="text-[12.5px] font-semibold text-text truncate" title={item.name}>
            {item.name}
          </span>
        </button>
        <button
          type="button"
          aria-pressed={favorited}
          title={favorited ? 'Remove from favorites' : 'Add to favorites'}
          onClick={() => onToggleFavorite(item.name)}
          className={`flex-shrink-0 px-1 py-0.5 rounded-md text-[13px] leading-none transition-colors ${
            favorited ? 'text-accent4' : 'text-muted/60 hover:text-accent4'
          }`}
        >
          {favorited ? '★' : '☆'}
        </button>
        <button
          type="button"
          title={`Search items with ${item.name} socketed`}
          onClick={() => onQuickSearchSlots(item.slots, item.name)}
          className="flex-shrink-0 bg-transparent border border-border text-muted hover:text-accent hover:border-accent/50 px-1.5 py-0.5 rounded-md text-[11px]"
        >
          Trade ↗
        </button>
      </div>

      {showGroup ? <div className="text-[10.5px] text-accent/80">{item.group}</div> : null}

      <div className="flex flex-col gap-1">
        {item.slots.map((slot) => {
          const active = selectedKeys.has(slot.key);
          return (
            <div
              key={slot.key}
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition-colors ${
                active
                  ? 'bg-accent/[0.14] border-accent/40 text-text'
                  : 'bg-bg border-border/70 text-muted hover:border-accent/40'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleSlot(slot.key)}
                className="flex-1 min-w-0 text-left flex items-baseline gap-1.5"
                title={slot.slot ? `${slot.slot}: ${slot.text}` : slot.text}
              >
                {slot.slot ? (
                  <span className="text-[10.5px] font-semibold text-accent flex-shrink-0">
                    {slot.slot}:
                  </span>
                ) : null}
                <span className="truncate">{slot.text}</span>
              </button>
              {item.slots.length > 1 ? (
                <button
                  type="button"
                  title={`Search ${slot.slot || 'items'} with ${item.name}`}
                  onClick={() =>
                    onQuickSearchSlots(
                      [slot],
                      slot.slot ? `${item.name} (${slot.slot})` : item.name
                    )
                  }
                  className="flex-shrink-0 text-muted hover:text-accent px-1 leading-none"
                >
                  ↗
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SocketPanel({ league, favorites = [], onToggleFavorite }) {
  const [groups, setGroups] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [activeGroup, setActiveGroup] = useState('');
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(() => new Set());
  const [tab, setTab] = useState('select');
  const [snippetTarget, setSnippetTarget] = useState(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    let cancelled = false;
    fetch(SOCKETS_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const parsed = parseBundledSockets(data);
        setGroups(parsed);
        if (parsed.length > 0) setActiveGroup(parsed[0].group);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e.message || 'Could not read the sockets file.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groupList = groups || [];
  const loading = groups === null && !loadError;

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const allItems = useMemo(() => groupList.flatMap((g) => g.items), [groupList]);
  const allSlots = useMemo(() => allItems.flatMap((item) => item.slots), [allItems]);

  const selectedCounts = useMemo(() => {
    const counts = {};
    for (const g of groupList) {
      counts[g.group] = g.items.filter((item) =>
        item.slots.some((s) => selectedKeys.has(s.key))
      ).length;
    }
    return counts;
  }, [groupList, selectedKeys]);

  const chosenSlots = useMemo(
    () => allSlots.filter((slot) => selectedKeys.has(slot.key)),
    [allSlots, selectedKeys]
  );

  const payload = useMemo(() => buildSocketPayload(chosenSlots), [chosenSlots]);
  const chosenLabel = useMemo(() => formatSocketLabel(chosenSlots), [chosenSlots]);
  const statGroup = payload ? payload.query.stats[0] : null;
  const statCount = statGroup ? statGroup.filters.length : 0;

  const trimmedQuery = query.trim().toLowerCase();
  const acrossAllGroups = Boolean(trimmedQuery) || onlyFavorites;

  const visibleItems = useMemo(() => {
    let list;
    if (acrossAllGroups) {
      list = allItems;
    } else {
      const current = groupList.find((g) => g.group === activeGroup) || groupList[0];
      list = current ? current.items : [];
    }
    if (onlyFavorites) {
      list = list.filter((item) => favoriteSet.has(item.name));
    }
    if (trimmedQuery) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedQuery) ||
          item.slots.some(
            (s) =>
              s.slot.toLowerCase().includes(trimmedQuery) ||
              s.text.toLowerCase().includes(trimmedQuery)
          )
      );
    }
    return list;
  }, [acrossAllGroups, allItems, groupList, activeGroup, onlyFavorites, favoriteSet, trimmedQuery]);

  function toggleSlot(key) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleItem(item) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      const allIn = item.slots.every((s) => next.has(s.key));
      for (const s of item.slots) {
        if (allIn) next.delete(s.key);
        else next.add(s.key);
      }
      return next;
    });
  }

  function exportFile() {
    const data = buildSocketsExport(groupList);
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      SOCKETS_FILE
    );
  }

  async function runSearch(targetPayload, title) {
    if (!targetPayload) return;
    const snippet = buildTradeSearchSnippet({ payload: targetPayload, league });
    setSnippetTarget({ title, snippet });
    if (await copyText(snippet)) {
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }
  }

  function quickSearchSlots(slots, title) {
    runSearch(buildSocketPayload(slots), title);
  }

  async function copySnippet() {
    if (!payload) return;
    if (await copyText(buildTradeSearchSnippet({ payload, league }))) {
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }
  }

  function openInExtension() {
    if (!payload) return;
    openWithExtensions(buildTradeSearchSnippet({ payload, league }));
  }

  const tabs = [
    { id: 'select', label: 'Select' },
    { id: 'result', label: selectedKeys.size > 0 ? `Result (${selectedKeys.size})` : 'Result' },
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
                'Loading socketable items…'
              ) : (
                <>
                  {allItems.length} socketables across {groupList.length} groups — select an item or
                  specific equipment slot to filter on{' '}
                  <span className="text-text font-medium">{league}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={exportFile} disabled={groupList.length === 0} className={ghostBtn}>
                Export .json
              </button>
              {selectedKeys.size > 0 ? (
                <button onClick={() => setSelectedKeys(new Set())} className={ghostBtn}>
                  Clear ({selectedKeys.size})
                </button>
              ) : null}
            </div>
          </div>

          {loadError ? (
            <div className="text-[11.5px] text-red-400 mb-2.5">
              Could not load {SOCKETS_URL} — {loadError}
            </div>
          ) : null}

          {loading ? (
            <div className="text-[12.5px] text-muted mt-2.5">Loading…</div>
          ) : groupList.length === 0 ? (
            <EmptyState text={`No socket items in ${SOCKETS_FILE}.`} />
          ) : (
            <>
              <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
                {groupList.map((g) => {
                  const active = !acrossAllGroups && g.group === activeGroup;
                  const picked = selectedCounts[g.group] || 0;
                  return (
                    <button
                      key={g.group}
                      type="button"
                      onClick={() => {
                        setActiveGroup(g.group);
                        if (trimmedQuery) setQuery('');
                        if (onlyFavorites) setOnlyFavorites(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-[12.5px] flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-accent/[0.14] border-accent/50 text-text font-medium'
                          : 'bg-panel2 border-border text-muted hover:text-text hover:border-accent'
                      }`}
                    >
                      <span>{g.group}</span>
                      <span className="text-[11px] text-muted">{g.items.length}</span>
                      {picked > 0 ? (
                        <span className="text-[10.5px] px-1.5 py-0.2 rounded bg-accent/20 text-accent font-semibold">
                          {picked}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 flex-wrap mb-3">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name, equipment slot, or modifier across all groups…"
                  className="flex-1 min-w-[180px] bg-bg border border-border text-text px-2.5 py-1.5 rounded-lg text-[13px]"
                />
                <label className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-text cursor-pointer flex-shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={onlyFavorites}
                    onChange={(e) => setOnlyFavorites(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Favorite{favorites.length > 0 ? ` (${favorites.length})` : ''}</span>
                </label>
                {query ? (
                  <button type="button" onClick={() => setQuery('')} className={ghostBtn}>
                    Clear
                  </button>
                ) : null}
              </div>

              {visibleItems.length === 0 ? (
                <EmptyState
                  text={
                    onlyFavorites && favorites.length === 0
                      ? 'No favorite socketables yet. Click ☆ on any card to favorite it.'
                      : `No socketables match your filter.`
                  }
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {visibleItems.map((item) => (
                    <SocketCard
                      key={`${item.group}:${item.name}`}
                      item={item}
                      selectedKeys={selectedKeys}
                      favorited={favoriteSet.has(item.name)}
                      showGroup={acrossAllGroups}
                      onToggleItem={toggleItem}
                      onToggleSlot={toggleSlot}
                      onToggleFavorite={onToggleFavorite}
                      onQuickSearchSlots={quickSearchSlots}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </>
      ) : payload ? (
        <div className="bg-panel2 border border-accent/40 rounded-xl px-3 py-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="flex-1 min-w-[160px] text-[12.5px] text-muted truncate"
              title={chosenSlots.map((s) => `${s.itemName} (${s.slot})`).join(' + ')}
            >
              Selected <span className="text-text font-medium">{chosenLabel}</span> — {statCount}{' '}
              stat{statCount === 1 ? '' : 's'}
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

          <div className="flex items-center gap-1.5 flex-wrap mt-2">
            {chosenSlots.map((slot) => (
              <button
                key={slot.key}
                type="button"
                onClick={() => toggleSlot(slot.key)}
                title={`Remove ${slot.itemName}${slot.slot ? ` (${slot.slot})` : ''}`}
                className="bg-bg border border-border hover:border-red-400/50 text-text text-[11.5px] px-2 py-0.5 rounded-md flex items-center gap-1.5"
              >
                <span>
                  {slot.itemName}
                  {slot.slot ? <span className="text-accent ml-1">({slot.slot})</span> : null}
                </span>
                <span className="text-muted">×</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState text="Select at least one socketable in the Select tab to see the result." />
      )}

      <SnippetModal
        open={Boolean(snippetTarget)}
        title={snippetTarget ? `Snippet — ${snippetTarget.title}` : 'Snippet'}
        snippet={snippetTarget ? snippetTarget.snippet : ''}
        onClose={() => setSnippetTarget(null)}
      />
    </>
  );
}
