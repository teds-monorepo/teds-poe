'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/Modal';
import { EmptyState } from '@/components/EmptyState';
import TradeConfigRow from './TradeConfigRow';
import { AdditionTab, ResultTab } from './MakerPanel';
import { downloadBlob } from '@/lib/zip';
import {
  DEFAULT_TRADE_GROUP,
  GROUP_STATS_URL,
  PAYLOADS_FILE,
  TRADE_GROUPS,
  buildTradePayloadMap,
  extractStatFilters,
  extractStatGroups,
  normalizeTradeGroup,
  parseBundledPayloads,
  parseTradePayloadJson,
  removeStatFilter,
  removeStatGroup,
  splitBundledConfigs,
  statFilterFallbackText,
  summarizeTradeConfig,
  updateStatFilter,
  updateStatGroup,
} from '@/lib/poe';
import { getStatTexts } from '@/lib/poeClientApi';

const PAYLOAD_PLACEHOLDER =
  '{"query":{"status":{"option":"online"},"stats":[{"type":"and","filters":[{"id":"explicit.stat_3299347043"}]}]},"sort":{"price":"asc"}}';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

const sectionLabel =
  'text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5 mt-2.5 first:mt-0';

export default function TradePanel({
  ready,
  configs,
  bundledPayloads,
  makerGroups,
  league,
  statTexts: parentStatTexts,
  onAdd,
  onUpdate,
  onRemove,
  onResetSeed,
  onAddMakerGroup,
  onRemoveMakerGroup,
}) {
  const [tab, setTab] = useState('select');
  const [activeGroup, setActiveGroup] = useState(DEFAULT_TRADE_GROUP);
  const [selectedBaseId, setSelectedBaseId] = useState(null);
  const [selectedGroups, setSelectedGroups] = useState(() => new Set());
  const [additionEntries, setAdditionEntries] = useState(null);
  const [additionLoadError, setAdditionLoadError] = useState('');
  const [additionStatTexts, setAdditionStatTexts] = useState({});
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState(DEFAULT_TRADE_GROUP);
  const [payloadText, setPayloadText] = useState('');
  const [error, setError] = useState('');

  // Load bundled Addition stat groups once so switching between Addition and
  // Result is instant and never drops resolved group data.
  useEffect(() => {
    let cancelled = false;
    fetch(GROUP_STATS_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setAdditionEntries(parseBundledPayloads(data));
      })
      .catch((e) => {
        if (!cancelled) setAdditionLoadError(e.message || 'Could not read the group file.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const savedAddition = makerGroups || [];
  const savedAdditionNames = useMemo(
    () => new Set(savedAddition.map((g) => g.name)),
    [savedAddition]
  );
  const bundledAddition = useMemo(
    () => (additionEntries || []).filter((e) => !savedAdditionNames.has(e.name)),
    [additionEntries, savedAdditionNames]
  );
  const allAdditionGroups = useMemo(
    () => [...savedAddition, ...bundledAddition],
    [savedAddition, bundledAddition]
  );
  const additionLoading = !ready || (additionEntries === null && !additionLoadError);

  const statTexts = useMemo(
    () => ({ ...(parentStatTexts || {}), ...additionStatTexts }),
    [parentStatTexts, additionStatTexts]
  );

  // Resolve stat display names for Addition groups lazily when Addition or
  // Result is opened (and skip ids already resolved by the Trade tab).
  const requestedAddition = useRef(new Set());
  useEffect(() => {
    if (tab !== 'addition' && tab !== 'result') return;
    const ids = [
      ...new Set(allAdditionGroups.flatMap((e) => extractStatFilters(e.payload).map((f) => f.id))),
    ];
    const wanted = ids.filter(
      (id) => !requestedAddition.current.has(id) && !(parentStatTexts && parentStatTexts[id])
    );
    if (wanted.length === 0) return;

    for (const id of wanted) requestedAddition.current.add(id);
    getStatTexts(wanted).then((res) => {
      if (res.ok) setAdditionStatTexts((prev) => ({ ...prev, ...res.texts }));
      else for (const id of wanted) requestedAddition.current.delete(id);
    });
  }, [tab, allAdditionGroups, parentStatTexts]);

  const countsByGroup = useMemo(() => {
    const counts = Object.fromEntries(TRADE_GROUPS.map((g) => [g, 0]));
    for (const c of configs) {
      const g = normalizeTradeGroup(c.group);
      counts[g] = (counts[g] || 0) + 1;
    }
    return counts;
  }, [configs]);

  const groupConfigs = useMemo(
    () => configs.filter((c) => normalizeTradeGroup(c.group) === activeGroup),
    [configs, activeGroup]
  );

  const { own, bundled } = useMemo(
    () => splitBundledConfigs(groupConfigs, bundledPayloads),
    [groupConfigs, bundledPayloads]
  );

  const baseConfig = useMemo(
    () => (selectedBaseId ? configs.find((c) => c.id === selectedBaseId) || null : null),
    [configs, selectedBaseId]
  );

  const chosenAddition = useMemo(
    () => allAdditionGroups.filter((e) => selectedGroups.has(e.name)),
    [allAdditionGroups, selectedGroups]
  );

  function openNew() {
    setEditingId(null);
    setName('');
    setGroup(activeGroup);
    setPayloadText('');
    setError('');
    setOpen(true);
  }

  function openEdit(config) {
    setEditingId(config.id);
    setName(config.name);
    setGroup(normalizeTradeGroup(config.group));
    setPayloadText(JSON.stringify(config.payload, null, 2));
    setError('');
    setOpen(true);
  }

  function save() {
    let payload;
    try {
      payload = parseTradePayloadJson(payloadText);
    } catch (e) {
      setError(e.message);
      return;
    }
    if (!name.trim()) {
      setError('Give the config a name.');
      return;
    }
    const nextGroup = normalizeTradeGroup(group);
    if (editingId) onUpdate(editingId, { name: name.trim(), group: nextGroup, payload });
    else onAdd({ name, group: nextGroup, payload });
    setActiveGroup(nextGroup);
    close();
  }

  function close() {
    setOpen(false);
    setEditingId(null);
    setError('');
  }

  function changeFilter(config, filter, patch) {
    onUpdate(config.id, { payload: updateStatFilter(config.payload, filter, patch) });
  }

  function changeGroup(config, group, patch) {
    onUpdate(config.id, { payload: updateStatGroup(config.payload, group.groupIndex, patch) });
  }

  function removeFilter(config, filter) {
    onUpdate(config.id, { payload: removeStatFilter(config.payload, filter) });
  }

  function removeGroup(config, group) {
    onUpdate(config.id, { payload: removeStatGroup(config.payload, group.groupIndex) });
  }

  function statGroups(config) {
    return extractStatGroups(config.payload).map((group) => ({
      ...group,
      filters: group.filters.map((f) => ({
        ...f,
        text: statTexts[f.id] || statFilterFallbackText(f.id),
      })),
    }));
  }

  function exportFile() {
    const all = splitBundledConfigs(configs, bundledPayloads);
    const data = buildTradePayloadMap([...all.own, ...all.bundled]);
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      PAYLOADS_FILE
    );
  }

  function toggleGroup(groupName) {
    setSelectedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) next.delete(groupName);
      else next.add(groupName);
      return next;
    });
  }

  function clearGroups() {
    setSelectedGroups(new Set());
  }

  function handleSelectTrade(config) {
    setSelectedBaseId(config.id);
    setTab('result');
  }

  const additionLabel =
    selectedGroups.size > 0 ? `Addition (${selectedGroups.size})` : 'Addition';

  const resultLabel = baseConfig
    ? selectedGroups.size > 0
      ? `Result (${baseConfig.name} + ${selectedGroups.size})`
      : `Result (${baseConfig.name})`
    : selectedGroups.size > 0
      ? `Result (${selectedGroups.size})`
      : 'Result';

  const tabs = [
    { id: 'select', label: 'Select' },
    { id: 'addition', label: additionLabel, tone: 'accent3' },
    { id: 'result', label: resultLabel },
  ];

  const row = (c, removable) => (
    <TradeConfigRow
      key={c.id}
      config={c}
      summary={summarizeTradeConfig(c)}
      groups={statGroups(c)}
      selected={c.id === selectedBaseId}
      onSelect={handleSelectTrade}
      onEdit={openEdit}
      onDelete={removable ? onRemove : null}
      onGroupChange={(group, patch) => changeGroup(c, group, patch)}
      onGroupRemove={(group) => removeGroup(c, group)}
      onFilterChange={(filter, patch) => changeFilter(c, filter, patch)}
      onFilterRemove={(filter) => removeFilter(c, filter)}
    />
  );

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3.5 border-b border-border">
        {tabs.map((t) => {
          const active = t.id === tab;
          const activeCls =
            t.tone === 'accent3'
              ? 'bg-accent3/[0.16] border-accent3/40 text-text font-medium'
              : 'bg-accent/[0.14] border-accent/30 text-text font-medium';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              title={t.label}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border max-w-[320px] truncate transition-colors ${
                active
                  ? activeCls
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
          <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3 border-b border-border">
            {TRADE_GROUPS.map((g) => {
              const active = g === activeGroup;
              const count = countsByGroup[g] || 0;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setActiveGroup(g)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] border flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-accent/[0.14] border-accent/30 text-text'
                      : 'border-transparent text-muted hover:text-text hover:bg-panel2'
                  }`}
                >
                  <span>{g}</span>
                  <span className="text-[11px] text-muted">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between items-center gap-3 mb-2.5 flex-wrap">
            <div className="text-[12.5px] text-muted">
              Searching <span className="text-text font-medium">{league}</span> —{' '}
              {groupConfigs.length} config{groupConfigs.length === 1 ? '' : 's'} in{' '}
              <span className="text-text font-medium">{activeGroup}</span> ({configs.length} total)
            </div>
            <div className="flex items-center gap-2">
              <button onClick={openNew} className={ghostBtn}>
                + New config
              </button>
              <button onClick={exportFile} disabled={configs.length === 0} className={ghostBtn}>
                Export .json
              </button>
              {onResetSeed ? (
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        'Reset all trade configs back to the bundled seed? Your custom/edited trade configs will be replaced.'
                      )
                    ) {
                      onResetSeed();
                    }
                  }}
                  className={ghostBtn}
                >
                  Reset seed
                </button>
              ) : null}
            </div>
          </div>

          {!ready ? (
            <EmptyState text="Loading…" />
          ) : groupConfigs.length === 0 ? (
            <EmptyState
              text={`No saved configs in ${activeGroup} yet — add one with a trade payload.`}
            />
          ) : (
            <div className="flex flex-col">
              {own.length > 0 ? (
                <>
                  <div className={sectionLabel}>Your configs</div>
                  <div className="flex flex-col gap-2.5">{own.map((c) => row(c, true))}</div>
                </>
              ) : null}

              {bundled.length > 0 ? (
                <>
                  {own.length > 0 ? <div className={sectionLabel}>Bundled</div> : null}
                  <div className="flex flex-col gap-2.5">{bundled.map((c) => row(c, false))}</div>
                </>
              ) : null}
            </div>
          )}
        </>
      ) : tab === 'addition' ? (
        <AdditionTab
          loading={additionLoading}
          loadError={additionLoadError}
          saved={savedAddition}
          bundled={bundledAddition}
          groups={allAdditionGroups}
          selectedGroups={selectedGroups}
          league={league}
          statTexts={statTexts}
          onToggleGroup={toggleGroup}
          onClearGroups={clearGroups}
          onAddGroup={onAddMakerGroup}
          onRemoveGroup={onRemoveMakerGroup}
        />
      ) : (
        <ResultTab
          baseConfig={baseConfig}
          chosen={chosenAddition}
          league={league}
          statTexts={statTexts}
          onSelectTrade={() => setTab('select')}
          onOpenAddition={() => setTab('addition')}
          onClearBase={() => setSelectedBaseId(null)}
          onToggleGroup={toggleGroup}
          onClearGroups={clearGroups}
          onUpdateBase={onUpdate}
          onSaveAsNew={({ name: newName, group: newGroup, payload }) => {
            onAdd({ name: newName, group: newGroup, payload });
            setActiveGroup(normalizeTradeGroup(newGroup));
          }}
        />
      )}

      <Modal
        open={open}
        title={editingId ? 'Edit trade config' : 'New trade config'}
        onClose={close}
      >
        <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Resistance"
          className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
        />
        <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Category</label>
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
        >
          {TRADE_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Payload (JSON)</label>
        <textarea
          value={payloadText}
          onChange={(e) => setPayloadText(e.target.value)}
          placeholder={PAYLOAD_PLACEHOLDER}
          spellCheck={false}
          className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[12px] font-mono min-h-[140px] resize-y"
        />
        {error ? <div className="text-[12.5px] text-red-400 mt-2">{error}</div> : null}
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={close}
            className="bg-transparent border border-border text-text px-3.5 py-2 rounded-lg text-[13.5px]"
          >
            Cancel
          </button>
          <button
            onClick={save}
            className="bg-accent text-white px-3.5 py-2 rounded-lg text-[13.5px] font-medium"
          >
            {editingId ? 'Save changes' : 'Save config'}
          </button>
        </div>
      </Modal>
    </>
  );
}
