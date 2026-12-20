'use client';

import { useState } from 'react';
import NumberField from './NumberField';
import { parseStatBound, statGroupHasBounds, statGroupHelp, statGroupLabel } from '@/lib/poe';

const boundWidth = 'w-[68px]';

/**
 * One `query.stats` group, laid out like the trade site's filter panel: the
 * group's name and type, its own range when the type carries one, then a row
 * per stat.
 */
export function StatGroup({
  group,
  sourceLabel,
  onGroupChange,
  onGroupRemove,
  onFilterChange,
  onFilterRemove,
}) {
  const label = statGroupLabel(group.type);
  const help = statGroupHelp(group.type);

  return (
    <div
      className={`bg-bg border rounded-lg px-3 pt-2.5 pb-3 ${
        sourceLabel ? 'border-border border-l-2 border-l-accent3' : 'border-border'
      }`}
    >
      <div className="flex items-center gap-2 flex-wrap pb-2 mb-2.5 border-b border-border/80">
        <input
          type="checkbox"
          checked={!group.disabled}
          title={group.disabled ? 'Enable this group' : 'Disable this group'}
          onChange={(e) => onGroupChange(group, { disabled: !e.target.checked })}
          className="flex-shrink-0 accent-accent"
        />
        <span
          className={`text-[11px] uppercase tracking-wide font-semibold ${
            group.disabled ? 'text-muted/50 line-through' : 'text-muted'
          }`}
        >
          {label}
        </span>
        {sourceLabel ? (
          <span
            className="text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-accent3/[0.15] border border-accent3/30 text-accent3 truncate max-w-[260px]"
            title={`Added from ${sourceLabel}`}
          >
            + {sourceLabel}
          </span>
        ) : null}
        {help ? (
          <span className="text-[11px] text-muted/60 cursor-help" title={help}>
            (?)
          </span>
        ) : null}
        <span className="flex-1 min-w-0" />
        {statGroupHasBounds(group.type) ? (
          <>
            <NumberField
              className={boundWidth}
              placeholder="min"
              value={group.min}
              dimmed={group.disabled}
              onCommit={(text) => onGroupChange(group, { min: parseStatBound(text) })}
            />
            <NumberField
              className={boundWidth}
              placeholder="max"
              value={group.max}
              dimmed={group.disabled}
              onCommit={(text) => onGroupChange(group, { max: parseStatBound(text) })}
            />
          </>
        ) : null}
        {onGroupRemove ? (
          <div
            title="Remove this stat group"
            onClick={() => onGroupRemove(group)}
            className="text-muted hover:text-red-400 hover:bg-red-400/10 cursor-pointer text-base leading-none px-1.5 py-0.5 rounded-md flex-shrink-0"
          >
            ×
          </div>
        ) : statGroupHasBounds(group.type) ? (
          <span className="w-[26px] flex-shrink-0" />
        ) : null}
      </div>

      <div className={`flex flex-col gap-1 ${group.disabled ? 'opacity-50' : ''}`}>
        {group.filters.map((f) => (
          <div
            key={`${f.groupIndex}.${f.filterIndex}.${f.id}`}
            className="flex items-center gap-2 flex-wrap"
          >
            <input
              type="checkbox"
              checked={!f.disabled}
              title={f.disabled ? 'Enable this filter' : 'Disable this filter'}
              onChange={(e) => onFilterChange(f, { disabled: !e.target.checked })}
              className="flex-shrink-0 accent-accent"
            />
            <span
              className={`flex-1 min-w-[140px] text-[12px] uppercase tracking-wide truncate ${
                f.disabled ? 'text-muted/50 line-through' : 'text-text'
              }`}
              title={f.text}
            >
              {f.text}
            </span>
            <NumberField
              className={boundWidth}
              placeholder="min"
              value={f.min}
              dimmed={f.disabled}
              onCommit={(text) => onFilterChange(f, { min: parseStatBound(text) })}
            />
            <NumberField
              className={boundWidth}
              placeholder="max"
              value={f.max}
              dimmed={f.disabled}
              onCommit={(text) => onFilterChange(f, { max: parseStatBound(text) })}
            />
            <div
              title="Remove this filter"
              onClick={() => onFilterRemove(f)}
              className="text-muted hover:text-red-400 hover:bg-red-400/10 cursor-pointer text-base leading-none px-1.5 py-0.5 rounded-md flex-shrink-0"
            >
              ×
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TradeConfigRow({
  config,
  summary,
  groups,
  selected,
  onSelect,
  onCopy,
  onOpenExtension,
  onDelete,
  onEdit,
  onGroupChange,
  onGroupRemove,
  onFilterChange,
  onFilterRemove,
  copied,
}) {
  // Filters stay hidden until asked for, so a list of configs reads as a list
  // of names rather than a wall of stat rows.
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`bg-panel2 border rounded-xl px-3.5 py-2.5 transition-colors ${
        selected ? 'border-accent/60 bg-accent/[0.06]' : 'border-border hover:border-border/80'
      }`}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          title={open ? 'Hide stat filters' : 'Show stat filters'}
          className="flex-1 min-w-[140px] text-left flex items-center gap-2"
        >
          <span className="text-muted text-[10px] leading-none w-2.5 flex-shrink-0">
            {open ? '▼' : '▶'}
          </span>
          <span className="min-w-0 flex-1 flex items-baseline gap-2">
            <span className="text-[12.5px] font-semibold truncate">{config.name}</span>
            {summary ? <span className="text-[11px] text-muted truncate">{summary}</span> : null}
          </span>
        </button>
        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(config)}
            title="Select this trade and open Result"
            className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium border ${
              selected
                ? 'bg-accent text-white border-accent'
                : 'bg-accent/[0.12] border-accent/30 text-accent hover:bg-accent/20'
            }`}
          >
            {selected ? 'Selected' : 'Select'}
          </button>
        ) : null}
        <button
          onClick={() => onEdit(config)}
          title="Edit payload JSON"
          className="flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px]"
        >
          Edit
        </button>
        {onCopy ? (
          <button
            onClick={() => onCopy(config)}
            className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-[12.5px] ${
              copied
                ? 'bg-transparent border border-accent2/40 text-accent2'
                : 'bg-transparent border border-border text-muted hover:text-text'
            }`}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        ) : null}
        {onOpenExtension ? (
          <button
            onClick={() => onOpenExtension(config)}
            className="flex-shrink-0 bg-accent text-white font-medium px-3 py-1.5 rounded-lg text-[12.5px]"
          >
            Open With Extensions
          </button>
        ) : null}
        {onDelete ? (
          <div
            title="Delete this config"
            className="text-muted hover:text-red-400 hover:bg-red-400/10 cursor-pointer text-base leading-none px-1.5 py-0.5 rounded-md flex-shrink-0"
            onClick={() => onDelete(config.id)}
          >
            ×
          </div>
        ) : null}
      </div>

      {!open ? null : groups.length === 0 ? (
        <div className="mt-2.5 text-[12.5px] text-muted">This config has no stat filters.</div>
      ) : (
        <div className="mt-2.5 flex flex-col gap-2.5">
          {groups.map((group) => (
            <StatGroup
              key={group.groupIndex}
              group={group}
              onGroupChange={onGroupChange}
              onGroupRemove={onGroupRemove}
              onFilterChange={onFilterChange}
              onFilterRemove={onFilterRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
