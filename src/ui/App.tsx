import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ClipboardList,
  FileCheck2,
  MessageSquareMore,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { analyze } from '../engine/analyze';
import { TO_BE_CONFIRMED } from '../engine/brief';
import { formatQuestionsAsMessage } from '../engine/questions';
import type { Analysis } from '../engine/types';
import { EmptyState } from './components/EmptyState';
import { ExplainerModal } from './components/ExplainerModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { Legend } from './components/Legend';
import { OriginalPane } from './components/OriginalPane';
import { ReviewTable, type LabelFilter } from './components/ReviewTable';
import { Toast } from './components/Toast';

type WorkspaceTab = 'review' | 'brief' | 'checklist' | 'questions';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored =
      typeof window.localStorage?.getItem === 'function'
        ? window.localStorage.getItem('briefready-theme')
        : null;
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage access restrictions
  }
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [rawInput, setRawInput] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('review');
  const [filter, setFilter] = useState<LabelFilter>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [hoveredFindingId, setHoveredFindingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [explainerOpen, setExplainerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const markRefs = useRef<Map<string, HTMLElement>>(new Map());
  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
  const gapRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      if (typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('briefready-theme', theme);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const registerMarkRef = useCallback((id: string, el: HTMLElement | null) => {
    if (el) markRefs.current.set(id, el);
    else markRefs.current.delete(id);
  }, []);

  const registerRowRef = useCallback((id: string, el: HTMLElement | null) => {
    if (el) rowRefs.current.set(id, el);
    else rowRefs.current.delete(id);
  }, []);

  const registerGapRef = useCallback((el: HTMLElement | null) => {
    gapRef.current = el;
  }, []);

  const runAnalysis = useCallback((textToAnalyze: string) => {
    if (!textToAnalyze.trim()) {
      setValidationError('Paste a client message or pick a sample request first.');
      return;
    }
    setValidationError(null);
    const result = analyze(textToAnalyze);
    setAnalysis(result);
    setSelectedFindingId(null);
    setHoveredFindingId(null);
    setFilter('all');
    setActiveTab('review');
  }, []);

  const handleSelectSample = useCallback(
    (sampleText: string, sampleTitle: string) => {
      setRawInput(sampleText);
      setValidationError(null);
      runAnalysis(sampleText);
      showToast(`Loaded "${sampleTitle}"`);
    },
    [runAnalysis, showToast],
  );

  const handleClear = useCallback(() => {
    setRawInput('');
    setAnalysis(null);
    setSelectedFindingId(null);
    setHoveredFindingId(null);
    setValidationError(null);
    setActiveTab('review');
  }, []);

  const handleSelectFinding = useCallback((id: string) => {
    setSelectedFindingId((prev) => (prev === id ? null : id));
    const rowEl = rowRefs.current.get(id);
    if (rowEl && typeof rowEl.scrollIntoView === 'function') {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, []);

  const activeFindingId = hoveredFindingId ?? selectedFindingId;

  const tabs = useMemo(
    () => [
      {
        id: 'review' as const,
        label: 'Review',
        count: analysis?.counts.total ?? 0,
        Icon: ClipboardList,
      },
      {
        id: 'brief' as const,
        label: 'Brief',
        count: analysis ? 5 : 0,
        Icon: FileCheck2,
      },
      {
        id: 'checklist' as const,
        label: 'Checklist',
        count: analysis?.checklist.length ?? 0,
        Icon: CheckSquare,
      },
      {
        id: 'questions' as const,
        label: 'Questions',
        count: analysis?.questions.length ?? 0,
        Icon: MessageSquareMore,
      },
    ],
    [analysis],
  );

  return (
    <div className="min-h-screen flex flex-col bg-desk-bg text-desk-ink">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenExplainer={() => setExplainerOpen(true)}
        onLogoClick={() => setAnalysis(null)}
      />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        {!analysis ? (
          <div className="space-y-8">
            <EmptyState />
            <InputPanel
              value={rawInput}
              onChange={(next) => {
                setRawInput(next);
                if (validationError && next.trim()) setValidationError(null);
              }}
              onReview={() => runAnalysis(rawInput)}
              onSelectSample={handleSelectSample}
              onClear={handleClear}
              validationError={validationError}
            />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Workspace action strip */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-semibold text-desk-ink">
                  Evidence Review
                </h1>
                <p className="text-xs text-desk-secondary tabular-nums">
                  {analysis.brief.settledCount} of {analysis.brief.totalPoints} points settled ·
                  analysed locally in {analysis.durationMs.toFixed(1)} ms
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runAnalysis(rawInput)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-desk-border bg-desk-surface px-3 py-2 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Re-run review
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-desk-border bg-desk-surface px-3 py-2 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Clear &amp; start over
                </button>
              </div>
            </div>

            <Legend />

            {/* 12-column Evidence Desk split */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5 lg:sticky lg:top-20">
                <OriginalPane
                  input={analysis.input}
                  analyzedLength={analysis.analyzedLength}
                  truncated={analysis.truncated}
                  findings={analysis.findings}
                  activeFindingId={activeFindingId}
                  selectedFindingId={selectedFindingId}
                  onSelectFinding={handleSelectFinding}
                  onHoverFinding={setHoveredFindingId}
                  onUpdateAndReanalyze={(nextText) => {
                    setRawInput(nextText);
                    runAnalysis(nextText);
                  }}
                  registerMarkRef={registerMarkRef}
                  registerGapRef={registerGapRef}
                />
              </div>

              <section
                aria-label="Structured review and outputs"
                className="lg:col-span-7 rounded-2xl border border-desk-border bg-desk-surface desk-shadow overflow-hidden"
              >
                {/* Tabs */}
                <div
                  role="tablist"
                  aria-label="BriefReady workspace views"
                  className="no-print flex overflow-x-auto border-b border-desk-border bg-desk-paper px-3 pt-2 gap-1"
                >
                  {tabs.map((tab) => {
                    const selected = activeTab === tab.id;
                    const TabIcon = tab.Icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        id={`tab-${tab.id}`}
                        aria-selected={selected}
                        aria-controls={`panel-${tab.id}`}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          selected
                            ? 'border-brand bg-desk-surface text-brand'
                            : 'border-transparent text-desk-secondary hover:text-desk-ink'
                        }`}
                      >
                        <TabIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span>{tab.label}</span>
                        <span className="rounded-full bg-desk-muted px-1.5 py-0.2 font-mono text-[11px] text-desk-secondary tabular-nums">
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab panels */}
                <div className="p-4 sm:p-6">
                  {activeTab === 'review' && (
                    <div role="tabpanel" id="panel-review" aria-labelledby="tab-review">
                      <ReviewTable
                        findings={analysis.findings}
                        counts={analysis.counts}
                        filter={filter}
                        onChangeFilter={setFilter}
                        activeFindingId={activeFindingId}
                        selectedFindingId={selectedFindingId}
                        onSelectFinding={handleSelectFinding}
                        onHoverFinding={setHoveredFindingId}
                        registerRowRef={registerRowRef}
                      />
                    </div>
                  )}

                  {activeTab === 'brief' && (
                    <div
                      role="tabpanel"
                      id="panel-brief"
                      aria-labelledby="tab-brief"
                      className="space-y-4"
                    >
                      <div className="rounded-xl border border-desk-border bg-desk-paper p-4">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-desk-tertiary">
                          Summary (Confirmed deliverables only)
                        </p>
                        <p className="mt-1 text-sm font-medium text-desk-ink">
                          {analysis.brief.summary}
                        </p>
                      </div>

                      {[
                        analysis.brief.deliverables,
                        analysis.brief.features,
                        analysis.brief.constraints,
                        analysis.brief.dates,
                        analysis.brief.responsibilities,
                      ].map((entry) => (
                        <div
                          key={entry.id}
                          className={`rounded-xl border p-4 ${
                            entry.isConfirmed
                              ? 'border-desk-border bg-desk-paper'
                              : 'gap-hatch border-dashed border-unclear-border'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-desk-secondary">
                              {entry.label}
                            </span>
                            <span className="font-mono text-[11px] text-desk-tertiary">
                              {entry.isConfirmed ? 'Confirmed quote' : TO_BE_CONFIRMED}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-desk-ink">{entry.value}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'checklist' && (
                    <div
                      role="tabpanel"
                      id="panel-checklist"
                      aria-labelledby="tab-checklist"
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-confirmed-text">
                          Confirmed deliverables &amp; features
                        </h3>
                        <ul className="mt-2 space-y-2">
                          {analysis.checklist.filter((i) => i.group === 'confirmed').length === 0 ? (
                            <li className="rounded-lg border border-dashed border-desk-border p-3 text-sm text-desk-secondary">
                              {TO_BE_CONFIRMED}
                            </li>
                          ) : (
                            analysis.checklist
                              .filter((i) => i.group === 'confirmed')
                              .map((item) => (
                                <li
                                  key={item.id}
                                  className="rounded-lg border border-desk-border bg-desk-paper px-3.5 py-2.5 text-sm text-desk-ink"
                                >
                                  {item.text}
                                </li>
                              ))
                          )}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-missing-text">
                          Needs client answer
                        </h3>
                        <ul className="mt-2 space-y-2">
                          {analysis.checklist
                            .filter((i) => i.group === 'needs-answer')
                            .map((item) => (
                              <li
                                key={item.id}
                                className="rounded-lg border border-dashed border-missing-border bg-missing-bg/35 px-3.5 py-2.5 text-sm text-desk-ink"
                              >
                                {item.text}
                              </li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {activeTab === 'questions' && (
                    <div
                      role="tabpanel"
                      id="panel-questions"
                      aria-labelledby="tab-questions"
                      className="space-y-3"
                    >
                      {analysis.questions.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-desk-border bg-desk-paper p-4"
                        >
                          <div className="flex items-center gap-2 text-xs">
                            <span className="rounded-full bg-brand-soft px-2 py-0.5 font-mono font-semibold text-brand">
                              P{q.priority}
                            </span>
                            <span className="font-medium text-desk-secondary">{q.topic}</span>
                          </div>
                          <p className="mt-2 text-sm font-medium text-desk-ink">{q.question}</p>
                        </div>
                      ))}

                      <div className="rounded-xl border border-desk-border bg-desk-muted/60 p-4">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-desk-tertiary">
                          Message preview
                        </p>
                        <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-desk-ink leading-relaxed">
                          {formatQuestionsAsMessage(analysis.questions)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      <Footer onOpenExplainer={() => setExplainerOpen(true)} />
      <ExplainerModal open={explainerOpen} onClose={() => setExplainerOpen(false)} />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
