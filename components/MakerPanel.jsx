'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/Modal';
import { EmptyState } from '@/components/EmptyState';
import { copyText, openWithExtensions } from './Snippet';
import { StatGroup } from './TradeConfigRow';
import { downloadBlob } from '@/lib/zip';
import {
  GROUP_STATS_FILE,
  GROUP_STATS_URL,
  MAKER_CATEGORIES,
  MAKER_FEATURE_GROUPS,
  buildPayloadMap,
  buildTradeSearchSnippet,
  disableStatGroups,
  extractStatFilters,
  extractStatGroups,
  makerGroupCategory,
  mergeTradePayloads,
  parseTradePayloadJson,
  pickStatGroup,
  removeStatFilter,
  removeStatGroup,
  statFilterFallbackText,
  statGroupLabel,
  summarizeTradeConfig,
  updateStatFilter,
  updateStatGroup,
} from '@/lib/poe';
import { getStatTexts } from '@/lib/poeClientApi';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

const sectionLabel =
  'text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5 mt-2.5 first:mt-0';

/** "20 – any", or null when the filter carries no bound at all. */
function boundText(min, max) {
  if (min == null && max == null) return null;
  return `${min == null ? 'any' : min} – ${max == null ? 'any' : max}`;
}

/** Read-only preview of one stat group entry when expanded in the Addition tab. */
function GroupPreview({ groups, statTexts }) {
  if (groups.length === 0) {
    return <div className="mt-2.5 text-[12.5px] text-muted">No stat filters in this group.</div>;
  }

  return (
    <div className="mt-2.5 flex flex-col gap-2">
      {groups.map((group) => (
        <div key={group.groupIndex} className="bg-bg border border-border rounded-lg px-2.5 py-2">
          <div className="flex items-center gap-2 pb-1.5 mb-1.5 border-b border-border">
            <span
              className={`text-[11px] uppercase tracking-wide font-semibold ${
                group.disabled ? 'text-muted/50 line-through' : 'text-muted'
              }`}
            >
              {statGroupLabel(group.type)}
            </span>
            {group.disabled ? <span className="text-[11px] text-muted/60">off</span> : null}
            <span className="flex-1 min-w-0" />
            {boundText(group.min, group.max) ? (
              <span className="flex-shrink-0 text-[11.5px] font-mono text-muted">
                {boundText(group.min, group.max)}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            {group.filters.map((filter) => {
              const text = statTexts[filter.id] || statFilterFallbackText(filter.id);
              return (
                <div
                  key={`${filter.groupIndex}.${filter.filterIndex}`}
                  className="flex items-center gap-2"
                >
                  <span
                    className={`flex-1 min-w-0 text-[12px] uppercase tracking-wide truncate ${
                      filter.disabled ? 'text-muted/50 line-through' : 'text-text'
                    }`}
                    title={text}
                  >
                    {text}
                  </span>
                  {boundText(filter.min, filter.max) ? (
                    <span className="flex-shrink-0 text-[11.5px] font-mono text-muted">
                      {boundText(filter.min, filter.max)}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** One selectable stat group entry: tick to add it to Result, expand to inspect its stats. */
function GroupRow({ entry, checked, open, statTexts, onToggle, onToggleOpen, onRemove }) {
  return (
    <div
      className={`bg-panel2 border rounded-xl px-3.5 py-2.5 transition-colors ${
        checked ? 'border-accent3/60 bg-accent3/[0.08]' : 'border-border hover:border-border/80'
      }`}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="checkbox"
          checked={checked}
          title={checked ? 'Remove group from Result' : 'Add group to Result'}
          onChange={() => onToggle(entry.name)}
          className="flex-shrink-0 accent-accent3"
        />
        <button
          type="button"
          onClick={() => onToggleOpen(entry.name)}
          aria-expanded={open}
          title={open ? 'Hide stat groups' : 'Show stat groups'}
          className="flex-1 min-w-[140px] text-left flex items-center gap-2"
        >
          <span className="text-muted text-[10px] leading-none w-2.5 flex-shrink-0">
            {open ? '▼' : '▶'}
          </span>
          <span className="min-w-0 flex-1 flex items-baseline gap-2">
            <span className="text-[12.5px] font-semibold truncate">{entry.name}</span>
            <span className="text-[11px] text-muted truncate">
              {summarizeTradeConfig({ payload: entry.payload })}
            </span>
          </span>
        </button>
        {onRemove ? (
          <div
            title="Delete this saved group"
            onClick={() => onRemove(entry)}
            className="text-muted hover:text-red-400 hover:bg-red-400/10 cursor-pointer text-base leading-none px-1.5 py-0.5 rounded-md flex-shrink-0"
          >
            ×
          </div>
        ) : null}
      </div>

      {open ? (
        <GroupPreview groups={extractStatGroups(entry.payload)} statTexts={statTexts} />
      ) : null}
    </div>
  );
}

/** Import one stat group out of a pasted payload into the Addition library. */
function NewGroupModal({ open, defaultCategory, existingNames, statTexts, onSave, onClose }) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState('Other');
  const [payloadText, setPayloadText] = useState('');
  const [chosen, setChosen] = useState(0);
  const [error, setError] = useState('');
  const [texts, setTexts] = useState({});
  const requested = useRef(new Set());

  useEffect(() => {
    if (!open) return;
    setName('');
    setGroup(MAKER_CATEGORIES.includes(defaultCategory) ? defaultCategory : 'Other');
    setPayloadText('');
    setChosen(0);
    setError('');
    setTexts({});
    requested.current = new Set();
  }, [open, defaultCategory]);

  const { payload, parseError } = useMemo(() => {
    if (!payloadText.trim()) return { payload: null, parseError: '' };
    try {
      return { payload: parseTradePayloadJson(payloadText), parseError: '' };
    } catch (e) {
      return { payload: null, parseError: e.message };
    }
  }, [payloadText]);

  const options = payload ? extractStatGroups(payload) : [];

  useEffect(() => setChosen(0), [payload]);

  useEffect(() => {
    if (!payload) return;

    const wanted = [...new Set(extractStatFilters(payload).map((f) => f.id))].filter(
      (id) => !requested.current.has(id)
    );
    if (wanted.length === 0) return;

    const timer = setTimeout(() => {
      for (const id of wanted) requested.current.add(id);
      getStatTexts(wanted).then((res) => {
        if (res.ok) setTexts((prev) => ({ ...prev, ...res.texts }));
        else for (const id of wanted) requested.current.delete(id);
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [payload]);

  const labelTexts = { ...statTexts, ...texts };

  function save() {
    if (!payload) {
      setError(parseError || 'Paste a payload that contains the group.');
      return;
    }
    if (!name.trim()) {
      setError('Give the group a name.');
      return;
    }
    if (existingNames.has(name.trim())) {
      setError('A group with that name is already in the list.');
      return;
    }
    if (options.length === 0) {
      setError('This payload has no stat group to import.');
      return;
    }
    onSave({ name: name.trim(), group, payload: pickStatGroup(payload, chosen) });
  }

  return (
    <Modal open={open} title="Import a stat group" onClose={onClose}>
      <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Name</label>
      <input
        type="text"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError('');
        }}
        placeholder="e.g. T1 Resistances"
        className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
      />

      <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Category</label>
      <select
        value={group}
        onChange={(e) => setGroup(e.target.value)}
        className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
      >
        {MAKER_FEATURE_GROUPS.map((fg) => (
          <optgroup key={fg.id} label={fg.label}>
            {fg.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Payload (JSON)</label>
      <textarea
        value={payloadText}
        onChange={(e) => {
          setPayloadText(e.target.value);
          setError('');
        }}
        placeholder='{"query":{"status":{"option":"online"},"stats":[{"type":"count","filters":[{"id":"explicit.stat_3299347043"}]}]}}'
        spellCheck={false}
        className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[12px] font-mono min-h-[120px] resize-y"
      />

      {parseError ? (
        <div className="text-[11.5px] text-red-400 mt-2">{parseError}</div>
      ) : options.length === 0 ? (
        <div className="text-[11.5px] text-muted mt-2">
          {payload
            ? 'This payload has no stat group to import.'
            : 'Paste a payload to list its stat groups.'}
        </div>
      ) : (
        <>
          <div className="text-[12.5px] text-muted mt-2.5 mb-1.5">
            Import which stat group? ({options.length} in this payload)
          </div>
          <div className="flex flex-col gap-1.5">
            {options.map((group, i) => (
              <label
                key={group.groupIndex}
                className={`flex gap-2 items-start bg-bg border rounded-lg px-2.5 py-2 cursor-pointer ${
                  chosen === i ? 'border-accent' : 'border-border'
                }`}
              >
                <input
                  type="radio"
                  name="addition-group-pick"
                  checked={chosen === i}
                  onChange={() => setChosen(i)}
                  className="mt-1 flex-shrink-0 accent-accent"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[11px] uppercase tracking-wide font-semibold text-muted">
                      {statGroupLabel(group.type)}
                    </span>
                    {boundText(group.min, group.max) ? (
                      <span className="text-[11.5px] font-mono text-muted">
                        {boundText(group.min, group.max)}
                      </span>
                    ) : null}
                    <span className="flex-1 min-w-0" />
                    <span className="text-[11px] text-muted">
                      {group.filters.length} filter{group.filters.length === 1 ? '' : 's'}
                    </span>
                  </span>
                  <span
                    className="block text-[12px] text-muted mt-1 line-clamp-2"
                    title={group.filters
                      .map((f) => labelTexts[f.id] || statFilterFallbackText(f.id))
                      .join(' · ')}
                  >
                    {group.filters
                      .map((f) => labelTexts[f.id] || statFilterFallbackText(f.id))
                      .join(' · ')}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </>
      )}

      {error ? <div className="text-[12.5px] text-red-400 mt-2">{error}</div> : null}

      <div className="flex justify-end gap-2 mt-4">
        <button
          onClick={onClose}
          className="bg-transparent border border-border text-text px-3.5 py-2 rounded-lg text-[13.5px]"
        >
          Cancel
        </button>
        <button
          onClick={save}
          className="bg-accent text-white px-3.5 py-2 rounded-lg text-[13.5px] font-medium"
        >
          Import group
        </button>
      </div>
    </Modal>
  );
}

/** Modal to save the merged payload as a new Trade config. */
function SaveAsTradeModal({ open, defaultName, onSave, onClose }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(defaultName || '');
    setError('');
  }, [open, defaultName]);

  function save() {
    if (!name.trim()) {
      setError('Give the trade config a name.');
      return;
    }
    onSave({ name: name.trim() });
  }

  return (
    <Modal open={open} title="Save search as Trade config" onClose={onClose}>
      <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Name</label>
      <input
        type="text"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError('');
        }}
        placeholder="e.g. Bow + Add Damage"
        className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
      />
      {error ? <div className="text-[12.5px] text-red-400 mt-2">{error}</div> : null}
      <div className="flex justify-end gap-2 mt-4">
        <button
          onClick={onClose}
          className="bg-transparent border border-border text-text px-3.5 py-2 rounded-lg text-[13.5px]"
        >
          Cancel
        </button>
        <button
          onClick={save}
          className="bg-accent text-white px-3.5 py-2 rounded-lg text-[13.5px] font-medium"
        >
          Save config
        </button>
      </div>
    </Modal>
  );
}

/**
 * Addition tab: stat-group library where ticking checkboxes automatically
 * appends those groups into the Result tab.
 */
export function AdditionTab({
  loading,
  loadError,
  saved,
  bundled,
  groups,
  selectedGroups,
  league,
  statTexts,
  onToggleGroup,
  onClearGroups,
  onAddGroup,
  onRemoveGroup,
}) {
  const [openNames, setOpenNames] = useState(() => new Set());
  const [featureId, setFeatureId] = useState(MAKER_FEATURE_GROUPS[0].id);
  const [category, setCategory] = useState(MAKER_FEATURE_GROUPS[0].categories[0]);
  const [newOpen, setNewOpen] = useState(false);

  const countsByCategory = useMemo(() => {
    const counts = {};
    for (const c of MAKER_CATEGORIES) counts[c] = 0;
    for (const entry of groups) {
      const cat = makerGroupCategory(entry);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [groups]);

  const countsByFeature = useMemo(() => {
    const counts = {};
    for (const fg of MAKER_FEATURE_GROUPS) {
      counts[fg.id] = fg.categories.reduce((sum, c) => sum + (countsByCategory[c] || 0), 0);
    }
    return counts;
  }, [countsByCategory]);

  const activeFeature = useMemo(
    () => MAKER_FEATURE_GROUPS.find((fg) => fg.id === featureId) || MAKER_FEATURE_GROUPS[0],
    [featureId]
  );

  const categoryTabs = useMemo(
    () => activeFeature.categories.filter((c) => c !== 'Other' || (countsByCategory.Other || 0) > 0),
    [activeFeature, countsByCategory]
  );

  function selectFeature(fg) {
    setFeatureId(fg.id);
    const visible = fg.categories.filter((c) => c !== 'Other' || (countsByCategory.Other || 0) > 0);
    setCategory(visible[0] || fg.categories[0]);
  }

  const visibleSaved = useMemo(
    () => saved.filter((g) => makerGroupCategory(g) === category),
    [saved, category]
  );
  const visibleBundled = useMemo(
    () => bundled.filter((e) => makerGroupCategory(e) === category),
    [bundled, category]
  );
  const visibleCount = visibleSaved.length + visibleBundled.length;

  function toggleOpen(name) {
    setOpenNames((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function removeGroup(entry) {
    onRemoveGroup(entry.id);
    if (selectedGroups.has(entry.name)) onToggleGroup(entry.name);
  }

  function exportFile() {
    const data = buildPayloadMap(groups);
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      GROUP_STATS_FILE
    );
  }

  const row = (entry, removable) => (
    <GroupRow
      key={entry.id || entry.name}
      entry={entry}
      checked={selectedGroups.has(entry.name)}
      open={openNames.has(entry.name)}
      statTexts={statTexts}
      onToggle={onToggleGroup}
      onToggleOpen={toggleOpen}
      onRemove={removable ? removeGroup : null}
    />
  );

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-2.5 border-b border-border">
        {MAKER_FEATURE_GROUPS.map((fg) => {
          const active = fg.id === activeFeature.id;
          const count = countsByFeature[fg.id] || 0;
          return (
            <button
              key={fg.id}
              type="button"
              onClick={() => selectFeature(fg)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-accent3/[0.16] border-accent3/40 text-text font-medium'
                  : 'border-transparent text-muted hover:text-text hover:bg-panel2'
              }`}
            >
              <span>{fg.label}</span>
              <span className="text-[11px] text-muted">{count}</span>
            </button>
          );
        })}
      </div>

      {categoryTabs.length > 1 ? (
        <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3 border-b border-border">
          {categoryTabs.map((cat) => {
            const active = cat === category;
            const count = countsByCategory[cat] || 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[12px] border flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-accent3/[0.16] border-accent3/40 text-text'
                    : 'border-transparent text-muted hover:text-text hover:bg-panel2'
                }`}
              >
                <span>{cat}</span>
                <span className="text-[11px] text-muted">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex justify-between items-center gap-3 flex-wrap mb-2.5">
        <div className="text-[12.5px] text-muted">
          {loading ? (
            'Loading groups…'
          ) : (
            <>
              {visibleCount} group{visibleCount === 1 ? '' : 's'} in {category} — tick to add to{' '}
              <span className="text-text font-medium">Result</span>, searching{' '}
              <span className="text-text font-medium">{league}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setNewOpen(true)} className={ghostBtn}>
            + New group
          </button>
          <button onClick={exportFile} disabled={groups.length === 0} className={ghostBtn}>
            Export .json
          </button>
          {selectedGroups.size > 0 ? (
            <button onClick={onClearGroups} className={ghostBtn}>
              Clear ({selectedGroups.size})
            </button>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <div className="text-[11.5px] text-red-400 mb-2.5">
          Could not load {GROUP_STATS_URL} — {loadError}
        </div>
      ) : null}

      <div className="flex flex-col">
        {visibleSaved.length > 0 ? (
          <>
            <div className={sectionLabel}>Your groups</div>
            <div className="flex flex-col gap-2">{visibleSaved.map((g) => row(g, true))}</div>
          </>
        ) : null}

        {loading ? (
          <div className="text-[12.5px] text-muted mt-2.5">Loading…</div>
        ) : visibleCount === 0 ? (
          <EmptyState text={`No groups in ${category} yet — import one with + New group.`} />
        ) : visibleBundled.length > 0 ? (
          <>
            {visibleSaved.length > 0 ? <div className={sectionLabel}>Bundled</div> : null}
            <div className="flex flex-col gap-2">{visibleBundled.map((e) => row(e, false))}</div>
          </>
        ) : null}
      </div>

      <NewGroupModal
        open={newOpen}
        defaultCategory={category}
        existingNames={new Set(groups.map((e) => e.name))}
        statTexts={statTexts}
        onSave={(group) => {
          onAddGroup(group);
          setNewOpen(false);
        }}
        onClose={() => setNewOpen(false)}
      />
    </>
  );
}

/**
 * Result tab: shows the selected Base Trade merged with any groups ticked in
 * the Addition tab, with inline stat editing, JSON preview, Update Trade,
 * Save as New, Copy and Open With Extensions.
 */
export function ResultTab({
  baseConfig,
  chosen,
  league,
  statTexts,
  onSelectTrade,
  onOpenAddition,
  onClearBase,
  onToggleGroup,
  onClearGroups,
  onUpdateBase,
  onSaveAsNew,
}) {
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [draftPayload, setDraftPayload] = useState(null);
  const [draftSources, setDraftSources] = useState([]);
  const [draftEdited, setDraftEdited] = useState(false);
  const timer = useRef(null);
  const noticeTimer = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(noticeTimer.current);
    },
    []
  );

  const autoMerged = useMemo(() => {
    const disabledChosen = chosen.map((entry) => ({
      ...entry,
      payload: disableStatGroups(entry.payload),
    }));
    return mergeTradePayloads([...(baseConfig ? [baseConfig] : []), ...disabledChosen]);
  }, [baseConfig, chosen]);

  const autoSources = useMemo(() => {
    const sources = [];
    if (baseConfig) {
      const baseStats =
        (baseConfig.payload && baseConfig.payload.query && baseConfig.payload.query.stats) || [];
      for (let i = 0; i < baseStats.length; i += 1) sources.push(null);
    }
    for (const entry of chosen) {
      const entryStats = (entry.payload && entry.payload.query && entry.payload.query.stats) || [];
      for (let i = 0; i < entryStats.length; i += 1) {
        if (entryStats[i] && typeof entryStats[i] === 'object') sources.push(entry.name);
      }
    }
    return sources;
  }, [baseConfig, chosen]);

  useEffect(() => {
    setDraftPayload(autoMerged);
    setDraftSources(autoSources);
    setDraftEdited(false);
  }, [autoMerged, autoSources]);

  const activePayload = draftPayload;

  const activeStatGroups = useMemo(() => {
    if (!activePayload) return [];
    return extractStatGroups(activePayload).map((group) => ({
      ...group,
      filters: group.filters.map((f) => ({
        ...f,
        text: statTexts[f.id] || statFilterFallbackText(f.id),
      })),
    }));
  }, [activePayload, statTexts]);

  function flashNotice(text) {
    clearTimeout(noticeTimer.current);
    setSavedNotice(text);
    noticeTimer.current = setTimeout(() => setSavedNotice(''), 1800);
  }

  async function copySnippet() {
    if (!activePayload) return;
    if (await copyText(buildTradeSearchSnippet({ payload: activePayload, league }))) {
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }
  }

  function openInExtension() {
    if (!activePayload) return;
    openWithExtensions(buildTradeSearchSnippet({ payload: activePayload, league }));
  }

  function handleDraftGroupChange(group, patch) {
    setDraftPayload((prev) => (prev ? updateStatGroup(prev, group.groupIndex, patch) : prev));
    setDraftEdited(true);
  }

  function handleDraftGroupRemove(group) {
    setDraftPayload((prev) => (prev ? removeStatGroup(prev, group.groupIndex) : prev));
    setDraftSources((prev) => prev.filter((_, idx) => idx !== group.groupIndex));
    setDraftEdited(true);
  }

  function handleDraftFilterChange(filter, patch) {
    setDraftPayload((prev) => (prev ? updateStatFilter(prev, filter, patch) : prev));
    setDraftEdited(true);
  }

  function handleDraftFilterRemove(filter) {
    setDraftPayload((prev) => (prev ? removeStatFilter(prev, filter) : prev));
    setDraftEdited(true);
  }

  function handleUpdateBase() {
    if (!baseConfig || !activePayload || !onUpdateBase) return;
    onUpdateBase(baseConfig.id, { payload: activePayload });
    onClearGroups();
    setDraftEdited(false);
    flashNotice(`Updated "${baseConfig.name}"`);
  }

  const chosenNames = [...(baseConfig ? [baseConfig.name] : []), ...chosen.map((e) => e.name)].join(
    ' + '
  );

  if (!activePayload) {
    return (
      <div className="bg-panel2 border border-border rounded-xl p-6 text-center">
        <div className="text-[13px] text-muted">
          Select a Trade in <span className="text-text font-medium">Select</span> or tick stat
          groups in <span className="text-accent3 font-medium">Addition</span> to build a result.
        </div>
        <div className="flex items-center justify-center gap-2 mt-3">
          <button
            type="button"
            onClick={onSelectTrade}
            className="bg-accent/[0.14] border border-accent/35 text-accent hover:bg-accent/20 px-3 py-1.5 rounded-lg text-[12.5px] font-medium"
          >
            Go to Select
          </button>
          <button
            type="button"
            onClick={onOpenAddition}
            className="bg-accent3/[0.14] border border-accent3/35 text-accent3 hover:bg-accent3/20 px-3 py-1.5 rounded-lg text-[12.5px] font-medium"
          >
            Go to Addition
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-panel2 border border-border rounded-xl p-4">
        {/* Zone 1: Header (Base Trade + Primary run actions) */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-[200px] flex-1">
            {baseConfig ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10.5px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-md bg-accent/15 border border-accent/30 text-accent">
                  Base Trade
                </span>
                <span className="text-[14.5px] font-semibold text-text truncate">
                  {baseConfig.name}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10.5px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-md bg-accent3/15 border border-accent3/35 text-accent3">
                  Addition Only
                </span>
                <span className="text-[13.5px] font-semibold text-text truncate">
                  {chosen.map((e) => e.name).join(' + ')}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap mt-1 text-[12px] text-muted">
              <span className="truncate" title={chosenNames}>
                {summarizeTradeConfig({ payload: activePayload })}
              </span>
              {draftEdited ? (
                <span className="text-[11px] px-1.5 py-0.2 rounded bg-accent/15 text-accent">
                  edited
                </span>
              ) : null}
              {savedNotice ? (
                <span className="text-[11.5px] text-accent2 font-medium">· {savedNotice}</span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={copySnippet}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors ${
                copied
                  ? 'bg-accent2/10 border-accent2/40 text-accent2'
                  : 'bg-bg border-border text-text hover:border-accent/50'
              }`}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={openInExtension}
              className="bg-accent hover:bg-accent/90 text-white font-medium px-3.5 py-1.5 rounded-lg text-[12.5px] transition-colors"
            >
              Open With Extensions
            </button>
          </div>
        </div>

        {/* Zone 2: Utility bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap mt-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center bg-bg border border-border rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setShowJson(false)}
                className={`px-2.5 py-1 rounded-md text-[12px] transition-colors ${
                  !showJson ? 'bg-accent/20 text-text font-medium' : 'text-muted hover:text-text'
                }`}
              >
                Filters ({activeStatGroups.length})
              </button>
              <button
                type="button"
                onClick={() => setShowJson(true)}
                className={`px-2.5 py-1 rounded-md text-[12px] transition-colors ${
                  showJson ? 'bg-accent/20 text-text font-medium' : 'text-muted hover:text-text'
                }`}
              >
                JSON
              </button>
            </div>

            <button
              type="button"
              onClick={onSelectTrade}
              className="text-[12px] text-accent hover:underline px-1"
            >
              {baseConfig ? 'Change trade' : 'Select a trade'}
            </button>
            {baseConfig ? (
              <button
                type="button"
                onClick={onClearBase}
                title="Detach base trade"
                className="text-[12px] text-muted hover:text-text underline px-1"
              >
                Clear base
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {draftEdited ? (
              <button
                type="button"
                onClick={() => {
                  setDraftPayload(autoMerged);
                  setDraftSources(autoSources);
                  setDraftEdited(false);
                }}
                className={ghostBtn}
              >
                Reset edits
              </button>
            ) : null}

            {baseConfig ? (
              <button
                type="button"
                onClick={handleUpdateBase}
                disabled={chosen.length === 0 && !draftEdited}
                title="Save merged stat groups back into this base Trade config"
                className={ghostBtn}
              >
                Update Trade
              </button>
            ) : null}

            <button type="button" onClick={() => setSaveAsOpen(true)} className={ghostBtn}>
              Save as New
            </button>
          </div>
        </div>

        {/* Addition chips */}
        {chosen.length > 0 ? (
          <div className="flex items-center gap-1.5 flex-wrap mt-3 pt-3 border-t border-border">
            <span className="text-[10.5px] uppercase tracking-wide font-semibold text-accent3 mr-1">
              Addition ({chosen.length}):
            </span>
            {chosen.map((entry) => (
              <span
                key={entry.name}
                className="inline-flex items-center gap-1.5 bg-accent3/[0.14] border border-accent3/35 text-text text-[12px] px-2 py-0.5 rounded-md"
              >
                <span className="truncate max-w-[220px]">{entry.name}</span>
                <button
                  type="button"
                  onClick={() => onToggleGroup(entry.name)}
                  title="Remove group"
                  className="text-muted hover:text-red-400 leading-none"
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={onClearGroups}
              className="text-[11.5px] text-muted hover:text-text ml-1 underline"
            >
              Clear all
            </button>
          </div>
        ) : null}

        {/* Zone 3: Filters / JSON content */}
        {showJson ? (
          <pre className="mt-3 bg-bg border border-border rounded-lg p-3 text-[12px] font-mono text-muted whitespace-pre-wrap break-all max-h-[460px] overflow-y-auto">
            {JSON.stringify(activePayload, null, 2)}
          </pre>
        ) : activeStatGroups.length === 0 ? (
          <div className="mt-3 py-4 text-center text-[12.5px] text-muted bg-bg/50 border border-dashed border-border rounded-lg">
            This search has no stat filters yet. Tick groups in the{' '}
            <button
              type="button"
              onClick={onOpenAddition}
              className="text-accent3 font-medium hover:underline"
            >
              Addition
            </button>{' '}
            tab to append stats.
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            {activeStatGroups.map((group) => (
              <StatGroup
                key={group.groupIndex}
                group={group}
                sourceLabel={draftSources[group.groupIndex] || null}
                onGroupChange={handleDraftGroupChange}
                onGroupRemove={handleDraftGroupRemove}
                onFilterChange={handleDraftFilterChange}
                onFilterRemove={handleDraftFilterRemove}
              />
            ))}
          </div>
        )}
      </div>

      <SaveAsTradeModal
        open={saveAsOpen}
        defaultName={chosenNames}
        onSave={({ name }) => {
          if (!activePayload || !onSaveAsNew) return;
          onSaveAsNew({ name, payload: activePayload });
          setSaveAsOpen(false);
          flashNotice(`Saved "${name}"`);
        }}
        onClose={() => setSaveAsOpen(false)}
      />
    </>
  );
}
