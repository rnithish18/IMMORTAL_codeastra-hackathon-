import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  Edit3,
  Eye,
  Info,
  MessageSquarePlus,
  RefreshCw,
} from 'lucide-react';
import { MAX_INPUT_CHARS } from '../../engine/normalize';
import type { Finding } from '../../engine/types';

export type OriginalViewMode = 'wrote' | 'settled';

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
  viewMode?: OriginalViewMode;
  onChangeViewMode?: (mode: OriginalViewMode) => void;
  onAskMissingFinding?: (finding: Finding) => void;
}

interface TextSlice {
  start: number;
  end: number;
  text: string;
  covering: Finding[];
}

const MARGIN_TITLES: Record<string, string> = {
  pages: 'No pages stated',
  features: 'No features stated',
  'content owner': 'No content owner',
  'text owner': 'Text owner unclear',
  'photos owner': 'Photos owner unclear',
  deadline: 'No deadline stated',
  budget: 'No budget stated',
  'done criteria': 'No acceptance criteria',
  revisions: 'No revisions stated',
  hosting: 'No hosting stated',
  approver: 'No approver stated',
  'target audience': 'No audience stated',
  platform: 'No platform stated',
  'design references': 'No design references',
  support: 'No support plan stated',
  'payment terms': 'No payment terms',
};

function formatMarginTitle(finding: Finding): string {
  const mapped = MARGIN_TITLES[finding.topic.toLowerCase()];
  if (mapped) return mapped;
  return `No ${finding.topic} stated`;
}

function countSettledWords(
  analyzedText: string,
  findings: readonly Finding[],
): { settledWords: number; totalWords: number } {
  const confirmedSpans = findings.filter(
    (f): f is Finding & { start: number; end: number } =>
      f.label === 'confirmed' && f.start !== undefined && f.end !== undefined,
  );

  let totalWords = 0;
  let settledWords = 0;
  const wordRe = /\S+/g;
  let m: RegExpExecArray | null;

  while ((m = wordRe.exec(analyzedText)) !== null) {
    totalWords += 1;
    const wStart = m.index;
    const wEnd = wStart + m[0].length;
    if (confirmedSpans.some((s) => wStart < s.end && wEnd > s.start)) {
      settledWords += 1;
    }
  }

  return { settledWords, totalWords };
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
  viewMode: controlledViewMode,
  onChangeViewMode,
  onAskMissingFinding,
}: OriginalPaneProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(input);
  const [mobileCollapsed, setMobileCollapsed] = useState(false);
  const [mobileGapsOpen, setMobileGapsOpen] = useState(false);
  const [wordCalcOpen, setWordCalcOpen] = useState(false);
  const [internalViewMode, setInternalViewMode] = useState<OriginalViewMode>('wrote');
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const markElsRef = useRef<Map<string, HTMLElement>>(new Map());
  const marginaliaWrapRef = useRef<HTMLDivElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const viewMode = controlledViewMode ?? internalViewMode;
  const isSettledView = viewMode === 'settled';

  const setViewMode = (mode: OriginalViewMode) => {
    setInternalViewMode(mode);
    onChangeViewMode?.(mode);
  };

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

  const missingFindings = useMemo(
    () => findings.filter((f) => f.label === 'missing'),
    [findings],
  );
  const missingCount = missingFindings.length;

  const analyzedText = input.slice(0, analyzedLength);
  const overflowText = truncated ? input.slice(analyzedLength) : '';
  const slices = useMemo(
    () => buildSegmentedSlices(analyzedText, spannedFindings),
    [analyzedText, spannedFindings],
  );

  const { settledWords, totalWords } = useMemo(
    () => countSettledWords(analyzedText, findings),
    [analyzedText, findings],
  );

  const scrollToAndPulse = (findingId: string) => {
    const el = markElsRef.current.get(findingId);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setPulsingId(findingId);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => setPulsingId(null), 1500);
  };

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

  const handleMinimapClick = (findingId: string) => {
    onSelectFinding(findingId);
    scrollToAndPulse(findingId);
  };

  const safeMaxLen = Math.max(1, analyzedLength);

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

      {/* 1.1 Fog / Fact segmented view bar */}
      {!editing && !mobileCollapsed && (
        <div className="border-b border-desk-border bg-desk-surface/50 px-4 py-2 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Evidence lens view"
              className="inline-flex rounded-lg border border-desk-border bg-desk-muted/70 p-0.5"
            >
              <button
                type="button"
                aria-pressed={!isSettledView}
                onClick={() => setViewMode('wrote')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  !isSettledView
                    ? 'bg-desk-surface text-desk-ink shadow-sm'
                    : 'text-desk-secondary hover:text-desk-ink'
                }`}
              >
                What they wrote
              </button>
              <button
                type="button"
                aria-pressed={isSettledView}
                onClick={() => setViewMode('settled')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  isSettledView
                    ? 'bg-brand text-[var(--on-brand)] shadow-sm'
                    : 'text-desk-secondary hover:text-desk-ink'
                }`}
              >
                <Eye className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                <span>What&apos;s settled</span>
                <kbd className="hidden sm:inline rounded border border-current/25 px-1 font-mono text-[9px] opacity-80">
                  F
                </kbd>
              </button>
            </div>

            <div className="relative flex items-center gap-1">
              <span className="font-mono text-[11px] text-desk-secondary tabular-nums">
                {settledWords} words settled of {totalWords}
              </span>
              <button
                type="button"
                onClick={() => setWordCalcOpen((v) => !v)}
                aria-expanded={wordCalcOpen}
                aria-label="How settled words are counted"
                className="rounded p-0.5 text-desk-tertiary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {wordCalcOpen && (
            <p className="rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-[11px] text-desk-secondary">
              Counts non-whitespace words overlapping Confirmed character spans (
              <code className="font-mono">input.slice(start, end)</code>) out of total analyzed
              words. Unconfirmed or ambiguous text dims smoothly without blurring or inventing facts.
            </p>
          )}
        </div>
      )}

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
        <div className="p-3 sm:p-4">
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
            <div className="space-y-3">
              {/* Desktop/tablet 3-rail layout: Minimap + Paper Text + Marginalia */}
              <div className="flex items-stretch gap-2.5">
                {/* 1.3 Slim Vertical Request Minimap (hidden on narrow mobile) */}
                <div
                  aria-label="Request evidence minimap"
                  className="hidden md:flex flex-col w-4 shrink-0 py-1"
                >
                  <div className="relative flex-1 min-h-[140px] w-full rounded-md border border-desk-border bg-desk-muted/50 overflow-hidden">
                    {spannedFindings.map((f) => {
                      if (f.start === undefined || f.end === undefined) return null;
                      const topPct = Math.min(95, (f.start / safeMaxLen) * 100);
                      const rawHeight = ((f.end - f.start) / safeMaxLen) * 100;
                      const heightPct = Math.max(4.5, Math.min(100 - topPct, rawHeight));
                      const isConf = f.label === 'confirmed';
                      const isSelected = activeFindingId === f.id;
                      return (
                        <button
                          key={`mm-${f.id}`}
                          type="button"
                          onClick={() => handleMinimapClick(f.id)}
                          aria-label={`Jump to ${f.label} quote: ${f.quote ?? ''}`}
                          title={`${f.label}: ${f.quote ?? ''}`}
                          style={{ top: `${topPct}%`, height: `${heightPct}%` }}
                          className={`absolute inset-x-0.5 rounded-[2px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                            isConf ? 'bg-confirmed-border' : 'minimap-unclear'
                          } ${isSelected ? 'ring-2 ring-brand' : ''}`}
                        />
                      );
                    })}

                    {missingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => marginaliaWrapRef.current?.focus()}
                        aria-label={`Jump to ${missingCount} missing gap notes`}
                        title={`${missingCount} unsettled gaps (no text spans)`}
                        className="absolute inset-x-0.5 bottom-0.5 h-2.5 rounded-[2px] border border-dashed border-missing-border bg-missing-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      />
                    )}
                  </div>
                </div>

                {/* Main plain-text quoted sheet */}
                <div className="relative min-w-0 flex-1 paper-note-bg rounded-xl border border-desk-border/70 p-3.5 sm:p-4">
                  <div className="font-mono text-[13px] leading-[1.8] text-desk-ink whitespace-pre-wrap break-words">
                    {slices.map((slice) => {
                      if (slice.covering.length === 0) {
                        return (
                          <span
                            key={`${slice.start}-${slice.end}`}
                            className={`transition-opacity duration-300 motion-reduce:transition-none ${
                              isSettledView ? 'opacity-25' : 'opacity-100'
                            }`}
                          >
                            {slice.text}
                          </span>
                        );
                      }

                      const sortedCov = [...slice.covering].sort((a, b) => {
                        if (a.label !== b.label) return a.label === 'unclear' ? -1 : 1;
                        return a.end! - a.start! - (b.end! - b.start!);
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
                        'inline cursor-pointer rounded px-0.5 py-0.5 text-left transition-all duration-300 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ';

                      if (isSettledView) {
                        if (hasConfirmed && hasUnclear) {
                          classNames +=
                            'bg-confirmed-bg text-confirmed-text confirmed-underline unclear-wavy opacity-100 ';
                        } else if (hasConfirmed) {
                          classNames +=
                            'bg-confirmed-bg text-confirmed-text confirmed-underline opacity-100 ';
                        } else {
                          // Unclear outside Confirmed dims softly without blur, retaining faint amber wavy underline
                          classNames +=
                            'bg-transparent text-unclear-text unclear-wavy opacity-25 ';
                        }
                      } else if (hasUnclear && hasConfirmed) {
                        classNames +=
                          'bg-unclear-bg text-unclear-text unclear-wavy border-b-2 border-confirmed-border ';
                      } else if (hasUnclear) {
                        classNames += 'bg-unclear-bg text-unclear-text unclear-wavy ';
                      } else {
                        classNames += 'bg-confirmed-bg text-confirmed-text confirmed-underline ';
                      }

                      if (isActive) {
                        classNames += 'ring-2 ring-brand/70 ';
                      } else if (isDimmed && !isSettledView) {
                        classNames += 'opacity-45 ';
                      }
                      if (isPulsing) {
                        classNames += 'pulse-highlight ';
                      }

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
                </div>

                {/* 1.2 Desktop Marginalia column for Missing decisions */}
                {missingCount > 0 && (
                  <aside
                    ref={(el) => {
                      marginaliaWrapRef.current = el as HTMLDivElement | null;
                      registerGapRef(el);
                    }}
                    tabIndex={0}
                    data-gap-anchor="true"
                    aria-label="Missing decisions margin notes"
                    className="hidden lg:flex lg:w-40 shrink-0 flex-col gap-2 max-h-[380px] overflow-y-auto pr-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-wider text-missing-text px-1">
                      Margin gaps ({missingCount})
                    </p>
                    {missingFindings.map((mf, idx) => {
                      const title = formatMarginTitle(mf);
                      const descId = `margin-desc-${mf.id.replace(/[^a-z0-9_-]/gi, '-')}`;
                      const tiltClass =
                        idx % 2 === 0
                          ? '-rotate-[0.7deg] motion-reduce:rotate-0'
                          : 'rotate-[0.7deg] motion-reduce:rotate-0';
                      const isSelected = activeFindingId === mf.id;

                      return (
                        <div
                          key={mf.id}
                          tabIndex={0}
                          aria-describedby={descId}
                          onMouseEnter={() => onHoverFinding(mf.id)}
                          onMouseLeave={() => onHoverFinding(null)}
                          onClick={() => onSelectFinding(mf.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectFinding(mf.id);
                            }
                          }}
                          className={`rounded-lg border border-dashed border-missing-border bg-missing-bg/75 p-2 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${tiltClass} ${
                            isSelected ? 'ring-2 ring-brand' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-missing-text leading-tight">
                              <CircleDashed
                                className="h-3 w-3 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span>{title}</span>
                            </span>
                          </div>
                          <span id={descId} className="sr-only">
                            {mf.reason}
                          </span>
                          {onAskMissingFinding && (
                            <div className="mt-1.5 flex justify-end">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAskMissingFinding(mf);
                                }}
                                aria-label={`Ask about ${title}`}
                                className="inline-flex items-center gap-1 rounded border border-missing-border bg-desk-surface px-1.5 py-0.5 text-[10px] font-semibold text-missing-text hover:bg-missing-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                              >
                                <MessageSquarePlus className="h-2.5 w-2.5" aria-hidden="true" />
                                Ask
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </aside>
                )}
              </div>

              {/* Mobile / Tablet collapsible "N gaps" marginalia drawer */}
              {missingCount > 0 && (
                <div className="lg:hidden border-t border-dashed border-desk-border pt-3">
                  <button
                    type="button"
                    aria-expanded={mobileGapsOpen}
                    onClick={() => setMobileGapsOpen((v) => !v)}
                    className="w-full inline-flex items-center justify-between gap-2 rounded-full border border-dashed border-missing-border bg-missing-bg px-3 py-1.5 text-xs font-semibold text-missing-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand tabular-nums"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <CircleDashed className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      {missingCount} gap{missingCount === 1 ? '' : 's'} (no quote exists)
                    </span>
                    {mobileGapsOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  {mobileGapsOpen && (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {missingFindings.map((mf) => {
                        const title = formatMarginTitle(mf);
                        const descId = `mob-margin-desc-${mf.id.replace(/[^a-z0-9_-]/gi, '-')}`;
                        return (
                          <div
                            key={mf.id}
                            tabIndex={0}
                            aria-describedby={descId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-missing-border bg-missing-bg/65 px-2.5 py-2"
                          >
                            <div>
                              <p className="text-xs font-semibold text-missing-text">{title}</p>
                              <span id={descId} className="sr-only">
                                {mf.reason}
                              </span>
                            </div>
                            {onAskMissingFinding && (
                              <button
                                type="button"
                                onClick={() => onAskMissingFinding(mf)}
                                aria-label={`Ask about ${title}`}
                                className="inline-flex shrink-0 items-center gap-1 rounded border border-missing-border bg-desk-surface px-2 py-1 text-[11px] font-semibold text-missing-text hover:bg-missing-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                              >
                                <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                                Ask
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
