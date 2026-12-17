'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { copyText, openWithExtensions } from './Snippet';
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

export default function SkillGemPanel({ league }) {
  const [quality, setQuality] = useState(null);
  const [sockets, setSockets] = useState(null);
  const [level, setLevel] = useState(null);
  const [plusOne, setPlusOne] = useState(false);
  const [copied, setCopied] = useState(false);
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
          <pre className="bg-bg border border-border rounded-lg p-3 text-[12px] font-mono text-muted whitespace-pre-wrap break-all max-h-[280px] overflow-y-auto">
            {JSON.stringify(payload, null, 2)}
          </pre>
        </div>
      ) : null}
    </>
  );
}
