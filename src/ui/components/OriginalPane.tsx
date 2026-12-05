import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { MAX_INPUT_CHARS } from '../../engine/normalize';
import type { Finding } from '../../engine/types';

interface OriginalPaneProps {
  input: string;
  analyzedLength: number;
  truncated: boolean;
  findings: readonly Finding[];
  activeFindingId: string | null;
  selectedFindingId: string | null;
  onSelectFinding: (id: string) => void;
  onHoverFinding: (id: string | null) => void;
  onUpdateAndReanalyze: (nextText: string) => void;
  registerMarkRef: (findingId: string, el: HTMLElement | null) => void;
  registerGapRef: (el: HTMLElement | null) => void;
  revealedCount?: number | null;
}

interface TextSlice {
  start: number;
  end: number;
  text: string;
  covering: Finding[];
}

function buildSegmentedSlices(text: string, spannedFindings: readonly Finding[]): TextSlice[] {
  const boundaries = new Set<number>([0, text.length]);
  for (const f of spannedFindings) {
    if (f.start !== undefined && f.end !== undefined) {
      const s = Math.max(0, Math.min(text.length, f.start));
      const e = Math.max(0, Math.min(text.length, f.end));
      if (e > s) {
        boundaries.add(s);
        boundaries.add(e);
      }
    }
  }

  const sorted = [...boundaries].sort((a, b) => a - b);
  const slices: TextSlice[] = [];

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const start = sorted[i]!;
    const end = sorted[i + 1]!;
    if (end <= start) continue;

    const covering = spannedFindings.filter(
      (f) => f.start !== undefined && f.end !== undefined && f.start <= start && f.end >= end,
    );

    slices.push({
      start,
      end,
      text: text.slice(start, end),
      covering,
    });
  }

  return slices;
}

export function OriginalPane({
  input,
  analyzedLength,
  truncated,
  findings,
  activeFindingId,
  selectedFindingId,
  onSelectFinding,
  onHoverFinding,
  onUpdateAndReanalyze,
  registerMarkRef,
  registerGapRef,
  revealedCount = null,
}: OriginalPaneProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(input);
  const [mobileCollapsed, setMobileCollapsed] = useState(false);
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const markElsRef = useRef<Map<string, HTMLElement>>(new Map());

  useEffect(() => {
    setDraft(input);
  }, [input]);

  const spannedFindings = useMemo(() => {
    const base = findings.filter(
      (f) => f.label !== 'missing' && f.start !== undefined && f.end !== undefined,
    );
    if (revealedCount === null) return base;
    return base.slice(0, revealedCount);
  }, [findings, revealedCount]);

  const missingCount = useMemo(
    () => findings.filter((f) => f.label === 'missing').length,
    [findings],
  );

  const analyzedText = input.slice(0, analyzedLength);
  const overflowText = truncated ? input.slice(analyzedLength) : '';
  const slices = useMemo(
    () => buildSegmentedSlices(analyzedText, spannedFindings),
    [analyzedText, spannedFindings],
  );

  // Scroll & pulse when a finding is selected from the Review table
  useEffect(() => {
    if (!selectedFindingId) return;
    const el = markElsRef.current.get(selectedFindingId);
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    setPulsingId(selectedFindingId);
    const timer = window.setTimeout(() => setPulsingId(null), 1500);
    return () => window.clearTimeout(timer);
  }, [selectedFindingId]);

  const handleSaveEdit = () => {
    setEditing(false);
    onUpdateAndReanalyze(draft);
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit();
    }
  };

  return (
    <section
      aria-label="Original client wording"
      className="rounded-2xl border border-desk-border bg-desk-paper desk-shadow overflow-hidden"
    >
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-border bg-desk-surface/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-desk-ink">
            Original Request
          </h2>
          <span className="font-mono text-[11px] text-desk-tertiary tabular-nums">
            {analyzedLength.toLocaleString()} chars
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!editing ? (
            <button
              type="button"
              onClick={() => {
                setDraft(input);
                setEditing(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              Edit original
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs font-medium text-desk-secondary hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileCollapsed((v) => !v)}
            aria-expanded={!mobileCollapsed}
            aria-label={mobileCollapsed ? 'Expand original request' : 'Collapse original request'}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 text-xs font-medium text-desk-secondary"
          >
            {mobileCollapsed ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {truncated && (
        <div
          role="status"
          className="border-b border-unclear-border bg-unclear-bg px-4 py-2 text-xs font-medium text-unclear-text"
        >
          Input exceeded {MAX_INPUT_CHARS.toLocaleString()} characters; highlights reflect the first{' '}
          {MAX_INPUT_CHARS.toLocaleString()} characters.
        </div>
      )}

      {!mobileCollapsed && (
        <div className="p-4 sm:p-5">
          {editing ? (
            <div className="space-y-3">
              <label htmlFor="inline-edit-original" className="sr-only">
                Edit original client request
              </label>
              <textarea
                id="inline-edit-original"
                rows={9}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleEditKeyDown}
                className="w-full rounded-xl border border-desk-border bg-desk-surface p-3.5 font-mono text-sm leading-relaxed text-desk-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-desk-tertiary">
                  Press Ctrl+Enter to re-highlight live
                </span>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Apply &amp; re-review
                </button>
              </div>
            </div>
          ) : (
            <div className="relative paper-note-bg rounded-xl border border-desk-border/70 p-4 sm:p-5">
              <div className="font-mono text-[13.5px] leading-[1.8] text-desk-ink whitespace-pre-wrap break-words">
                {slices.map((slice) => {
                  if (slice.covering.length === 0) {
                    return <span key={`${slice.start}-${slice.end}`}>{slice.text}</span>;
                  }

                  // Innermost / primary finding (prefers unclear nested inside confirmed, or shortest span)
                  const sortedCov = [...slice.covering].sort((a, b) => {
                    if (a.label !== b.label) return a.label === 'unclear' ? -1 : 1;
                    return (a.end! - a.start!) - (b.end! - b.start!);
                  });
                  const primary = sortedCov[0]!;
                  const hasConfirmed = slice.covering.some((f) => f.label === 'confirmed');
                  const hasUnclear = slice.covering.some((f) => f.label === 'unclear');

                  const isPrimaryStart = primary.start === slice.start;
                  const isActive =
                    activeFindingId !== null &&
                    slice.covering.some((f) => f.id === activeFindingId);
                  const isDimmed = activeFindingId !== null && !isActive;
                  const isPulsing =
                    pulsingId !== null && slice.covering.some((f) => f.id === pulsingId);

                  let classNames =
                    'inline cursor-pointer rounded px-0.5 py-0.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ';

                  if (hasUnclear && hasConfirmed) {
                    classNames +=
                      'bg-unclear-bg text-unclear-text unclear-wavy border-b-2 border-confirmed-border ';
                  } else if (hasUnclear) {
                    classNames += 'bg-unclear-bg text-unclear-text unclear-wavy ';
                  } else {
                    classNames += 'bg-confirmed-bg text-confirmed-text confirmed-underline ';
                  }

                  if (isActive) {
                    classNames += 'ring-2 ring-brand/70 ';
                  } else if (isDimmed) {
                    classNames += 'opacity-45 ';
                  }
                  if (isPulsing) {
                    classNames += 'pulse-highlight ';
                  }

                  // Register DOM element for the primary finding's first slice for scroll/evidence thread
                  const attachRef = (el: HTMLElement | null) => {
                    for (const cov of slice.covering) {
                      if (cov.start === slice.start) {
                        if (el) {
                          markElsRef.current.set(cov.id, el);
                        } else {
                          markElsRef.current.delete(cov.id);
                        }
                        registerMarkRef(cov.id, el);
                      }
                    }
                  };

                  return (
                    <mark
                      key={`${slice.start}-${slice.end}`}
                      ref={attachRef}
                      role="button"
                      tabIndex={0}
                      data-finding-id={primary.id}
                      aria-label={`${primary.label} ${primary.category}: ${primary.quote ?? slice.text}`}
                      onClick={() => onSelectFinding(primary.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectFinding(primary.id);
                        }
                      }}
                      onMouseEnter={() => onHoverFinding(primary.id)}
                      onMouseLeave={() => onHoverFinding(null)}
                      className={classNames}
                    >
                      {isPrimaryStart && (
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center mr-1 align-middle select-none"
                        >
                          {primary.label === 'unclear' ? (
                            <AlertTriangle className="h-3 w-3 inline" strokeWidth={2} />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 inline" strokeWidth={2} />
                          )}
                        </span>
                      )}
                      {slice.text}
                    </mark>
                  );
                })}

                {overflowText && (
                  <span className="text-desk-tertiary opacity-60">{overflowText}</span>
                )}
              </div>

              {/* Margin Gap Marker anchor for Missing findings */}
              {missingCount > 0 && (
                <div className="mt-4 pt-3 border-t border-dashed border-desk-border flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-desk-tertiary">
                    No quote exists in original text for unsettled items:
                  </span>
                  <span
                    ref={registerGapRef}
                    data-gap-anchor="true"
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-missing-border bg-missing-bg px-2.5 py-0.5 text-[11px] font-medium text-missing-text tabular-nums"
                  >
                    <CircleDashed className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    {missingCount} missing gap{missingCount === 1 ? '' : 's'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
