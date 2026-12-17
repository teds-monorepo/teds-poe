'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/Modal';
import SnippetModal, { copyText } from './Snippet';
import {
  SKILL_GEM_LEVELS,
  SKILL_GEM_QUALITIES,
  SKILL_GEM_SOCKETS,
  buildSkillGemPayload,
  buildTradeSearchSnippet,
  formatSkillGemLabel,
} from '@/lib/poe';

const ghostBtn =
  'flex-shrink-0 bg-transparent border border-border text-muted hover:text-text px-2.5 py-1.5 rounded-lg text-[12.5px] disabled:opacity-40';

const sectionLabel = 'text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5';

function optionBtnClass(active) {
  return `px-3 py-1.5 rounded-lg border text-[12.5px] text-center transition-colors ${
    active
      ? 'bg-accent/[0.14] border-accent/50 text-text font-medium'
      : 'bg-panel2 border-border text-muted hover:text-text hover:border-accent'
  }`;
}

export default function SkillGemPanel({ league, onAddConfig }) {
  const [quality, setQuality] = useState(null);
  const [sockets, setSockets] = useState(null);
  const [level, setLevel] = useState(null);
  const [plusOne, setPlusOne] = useState(false);
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const payload = useMemo(
    () => buildSkillGemPayload({ level, quality, sockets, plusOne }),
    [level, quality, sockets, plusOne]
  );
  const label = useMemo(
    () => formatSkillGemLabel({ level, quality, sockets, plusOne }),
    [level, quality, sockets, plusOne]
  );

  const hasSelection = quality != null || sockets != null || level != null || plusOne;

  function clear() {
    setQuality(null);
    setSockets(null);
    setLevel(null);
    setPlusOne(false);
  }

  async function search() {
    if (!payload) return;
    setSnippetOpen(true);
    if (await copyText(buildTradeSearchSnippet({ payload, league }))) {
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }
  }

  function openSave() {
    setSaveName(`[Skill Gem] ${label}`);
    setSaveOpen(true);
  }

  function save() {
    if (!payload || !saveName.trim()) return;
    onAddConfig({ name: saveName, payload });
    setSaveOpen(false);
  }

  return (
    <>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-3">
        <div className="text-[12.5px] text-muted">
          Select quality, sockets, and gem level to build a filter, searching{' '}
          <span className="text-text font-medium">{league}</span>
        </div>
        {hasSelection ? (
          <button onClick={clear} className={ghostBtn}>
            Clear
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <div className="bg-bg border border-border rounded-xl p-3">
          <div className={sectionLabel}>Quality</div>
          <div className="flex items-center gap-2 flex-wrap">
            {SKILL_GEM_QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={quality === q}
                onClick={() => setQuality((prev) => (prev === q ? null : q))}
                className={optionBtnClass(quality === q)}
              >
                {q}%
              </button>
            ))}
          </div>
        </div>

        <div className="bg-bg border border-border rounded-xl p-3">
          <div className={sectionLabel}>Sockets</div>
          <div className="flex items-center gap-2 flex-wrap">
            {SKILL_GEM_SOCKETS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={sockets === s}
                onClick={() => setSockets((prev) => (prev === s ? null : s))}
                className={optionBtnClass(sockets === s)}
              >
                {s} Socket{s === 1 ? '' : 's'}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-bg border border-border rounded-xl p-3">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            <div className="text-[11px] uppercase tracking-wide text-muted font-semibold">
              Skill Gem Level (exact min = max)
            </div>
            <button
              type="button"
              aria-pressed={plusOne}
              onClick={() => setPlusOne((prev) => !prev)}
              className={optionBtnClass(plusOne)}
            >
              +1 Level (Corrupted)
            </button>
          </div>
          {plusOne ? (
            <div className="text-[11.5px] text-muted mb-2">
              Searches corrupted gems at level + 1 with base level requirement capped (for Lv 1–19).
            </div>
          ) : null}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {SKILL_GEM_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                aria-pressed={level === lv}
                onClick={() => setLevel((prev) => (prev === lv ? null : lv))}
                className={optionBtnClass(level === lv)}
              >
                {plusOne ? `Level ${lv} → ${lv + 1}` : `Level ${lv}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {payload ? (
        <div className="mt-3 bg-panel2 border border-accent/40 rounded-xl px-3 py-3">
          <div className="flex items-center gap-3 flex-wrap mb-2.5">
            <div className="flex-1 min-w-[160px] text-[12.5px] text-muted truncate" title={label}>
              Skill Gem — <span className="text-text">{label}</span>
            </div>
            <button
              onClick={search}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-[13px] ${
                copied
                  ? 'bg-transparent border border-accent2/40 text-accent2'
                  : 'bg-accent text-white font-medium'
              }`}
            >
              {copied ? 'Copied' : 'Search'}
            </button>
            <button onClick={openSave} className={ghostBtn}>
              Save to Trade
            </button>
          </div>
          <pre className="bg-bg border border-border rounded-lg p-3 text-[12px] font-mono text-muted whitespace-pre-wrap break-all max-h-[280px] overflow-y-auto">
            {JSON.stringify(payload, null, 2)}
          </pre>
        </div>
      ) : null}

      <SnippetModal
        open={snippetOpen}
        title={`Snippet — Skill Gem (${label})`}
        snippet={payload ? buildTradeSearchSnippet({ payload, league }) : ''}
        league={league}
        onClose={() => setSnippetOpen(false)}
      />

      <Modal open={saveOpen} title="Save skill gem search" onClose={() => setSaveOpen(false)}>
        <label className="block text-[12.5px] text-muted mt-2.5 mb-1.5">Name</label>
        <input
          type="text"
          value={saveName}
          onChange={(e) => setSaveName(e.target.value)}
          placeholder="e.g. [Skill Gem] Lv 20 · Q20 · 5S"
          className="w-full bg-bg border border-border text-text px-2.5 py-2 rounded-lg text-[13.5px]"
        />
        <div className="text-[11.5px] text-muted mt-2.5">
          Adds it to the Trade tab, where it can be searched or edited like any other config.
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={() => setSaveOpen(false)}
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
    </>
  );
}
