import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Download,
  FileCheck2,
  Layers,
  MessageSquareMore,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { analyze } from '../engine/analyze';
import {
  briefStateFromAnalysis,
  exportFullMarkdown,
  exportFullPlainText,
  type EditableBriefState,
} from '../engine/export';
import { buildReadinessReport } from '../engine/readiness';
import { buildRequirementCards } from '../engine/requirements';
import type {
  Analysis,
  ChecklistItem,
  MessageTone,
  QuestionItem,
  RequirementCard,
} from '../engine/types';
import { BriefEditor } from './components/BriefEditor';
import { ChecklistEditor } from './components/ChecklistEditor';
import { ClarityMeter } from './components/ClarityMeter';
import { ConfirmModal } from './components/ConfirmModal';
import { ConfirmationSheet } from './components/ConfirmationSheet';
import { CopyButton } from './components/CopyButton';
import { EmptyState } from './components/EmptyState';
import { EvidenceThreads } from './components/EvidenceThreads';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { Legend } from './components/Legend';
import { OriginalPane } from './components/OriginalPane';
import { QuestionsPanel } from './components/QuestionsPanel';
import { ReadinessRadar } from './components/ReadinessRadar';
import {
  RequirementCards,
  type RequirementTracking,
} from './components/RequirementCards';
import { ReviewTable, type LabelFilter } from './components/ReviewTable';
import { Toast } from './components/Toast';
import { copyTextWithFallback } from './utils/clipboard';

const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);
const ExplainerModal = lazy(() =>
  import('./components/ExplainerModal').then((m) => ({ default: m.ExplainerModal })),
);
const ShortcutsDialog = lazy(() =>
  import('./components/ShortcutsDialog').then((m) => ({ default: m.ShortcutsDialog })),
);

type WorkspaceTab =
  | 'review'
  | 'requirements'
  | 'brief'
  | 'checklist'
  | 'questions'
  | 'confirmation';
type PendingAction = { kind: 'clear' } | { kind: 'rerun'; text: string } | null;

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

function getInitialSkipAnimation(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored =
      typeof window.localStorage?.getItem === 'function'
        ? window.localStorage.getItem('briefready-skip-anim')
        : null;
    if (stored === 'true') return true;
  } catch {
    // Ignore
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [skipAnimation, setSkipAnimation] = useState<boolean>(getInitialSkipAnimation);
  const [rawInput, setRawInput] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('review');
  const [filter, setFilter] = useState<LabelFilter>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [hoveredFindingId, setHoveredFindingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Editable outputs & tracking (preserved across tab switches)
  const [briefState, setBriefState] = useState<EditableBriefState | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set());
  const [messageTone, setMessageTone] = useState<MessageTone>('whatsapp');
  const [reqTracking, setReqTracking] = useState<Map<string, RequirementTracking>>(
    () => new Map(),
  );
  const [addedSuggestedTexts, setAddedSuggestedTexts] = useState<Set<string>>(
    () => new Set(),
  );
  const [hasEdits, setHasEdits] = useState(false);

  // Reveal animation state
  const [revealedCount, setRevealedCount] = useState<number | null>(null);

  // Modals & overlays
  const [explainerOpen, setExplainerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [toast, setToast] = useState<string | null>(null);

  const deskGridRef = useRef<HTMLDivElement | null>(null);
  const markRefs = useRef<Map<string, HTMLElement>>(new Map());
  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
  const gapRef = useRef<HTMLElement | null>(null);
  const revealTimerRef = useRef<number | null>(null);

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
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    try {
      if (typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('briefready-skip-anim', String(skipAnimation));
      }
    } catch {
      // Ignore
    }
  }, [skipAnimation]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Global '?' keyboard shortcut outside editable controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (!isEditable && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const startRevealAnimation = useCallback(
    (spannedTotal: number) => {
      if (revealTimerRef.current !== null) {
        window.clearInterval(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      const hasMatchMedia =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function';
      const prefersReduced =
        hasMatchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (skipAnimation || !hasMatchMedia || prefersReduced || spannedTotal <= 1) {
        setRevealedCount(null);
        return;
      }

      setRevealedCount(0);
      const totalDurationMs = 560;
      const stepMs = Math.max(35, Math.floor(totalDurationMs / spannedTotal));
      let current = 0;

      revealTimerRef.current = window.setInterval(() => {
        current += 1;
        if (current >= spannedTotal) {
          if (revealTimerRef.current !== null) {
            window.clearInterval(revealTimerRef.current);
            revealTimerRef.current = null;
          }
          setRevealedCount(null);
        } else {
          setRevealedCount(current);
        }
      }, stepMs);
    },
    [skipAnimation],
  );

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) {
        window.clearInterval(revealTimerRef.current);
      }
    };
  }, []);

  const commitAnalysis = useCallback(
    (textToAnalyze: string) => {
      if (!textToAnalyze.trim()) {
        setValidationError('Paste a client message or pick a sample request first.');
        return;
      }
      setValidationError(null);
      const result = analyze(textToAnalyze);
      setAnalysis(result);
      setBriefState(briefStateFromAnalysis(result));
      setChecklist(result.checklist);
      setQuestions(result.questions);
      setAskedIds(new Set());
      setReqTracking(new Map());
      setAddedSuggestedTexts(new Set());
      setHasEdits(false);
      setSelectedFindingId(null);
      setHoveredFindingId(null);
      setFilter('all');
      setActiveTab('review');

      const spannedCount = result.findings.filter((f) => f.label !== 'missing').length;
      startRevealAnimation(spannedCount);
    },
    [startRevealAnimation],
  );

  const executeClear = useCallback(() => {
    setRawInput('');
    setAnalysis(null);
    setBriefState(null);
    setChecklist([]);
    setQuestions([]);
    setAskedIds(new Set());
    setReqTracking(new Map());
    setAddedSuggestedTexts(new Set());
    setHasEdits(false);
    setSelectedFindingId(null);
    setHoveredFindingId(null);
    setValidationError(null);
    setActiveTab('review');
    setPendingAction(null);
  }, []);

  const requestClear = useCallback(() => {
    if (hasEdits) {
      setPendingAction({ kind: 'clear' });
      return;
    }
    executeClear();
  }, [hasEdits, executeClear]);

  const requestRerun = useCallback(
    (textOverride?: string) => {
      const targetText = textOverride ?? rawInput;
      if (hasEdits) {
        setPendingAction({ kind: 'rerun', text: targetText });
        return;
      }
      commitAnalysis(targetText);
    },
    [hasEdits, rawInput, commitAnalysis],
  );

  const handleSelectSample = useCallback(
    (sampleText: string, sampleTitle: string) => {
      setRawInput(sampleText);
      setValidationError(null);
      commitAnalysis(sampleText);
      showToast(`Loaded "${sampleTitle}"`);
    },
    [commitAnalysis, showToast],
  );

  const handleSelectFinding = useCallback((id: string) => {
    setSelectedFindingId((prev) => (prev === id ? null : id));
    const rowEl = rowRefs.current.get(id);
    if (rowEl && typeof rowEl.scrollIntoView === 'function') {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, []);

  const handleJumpToFinding = useCallback((findingId: string) => {
    setActiveTab('review');
    setSelectedFindingId(findingId);
    window.setTimeout(() => {
      const rowEl = rowRefs.current.get(findingId);
      if (rowEl && typeof rowEl.scrollIntoView === 'function') {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 40);
  }, []);

  // Brief editing handlers
  const handleBriefChange = useCallback(
    (field: keyof EditableBriefState, value: string) => {
      setBriefState((prev) => (prev ? { ...prev, [field]: value } : prev));
      setHasEdits(true);
    },
    [],
  );

  const handleBriefResetField = useCallback(
    (field: keyof EditableBriefState) => {
      if (!analysis) return;
      const generated = briefStateFromAnalysis(analysis);
      setBriefState((prev) => (prev ? { ...prev, [field]: generated[field] } : prev));
    },
    [analysis],
  );

  // Checklist handlers
  const handleToggleChecklist = useCallback((id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
    setHasEdits(true);
  }, []);

  const handleEditChecklist = useCallback((id: string, text: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text } : item)),
    );
    setHasEdits(true);
  }, []);

  const handleAddChecklist = useCallback(
    (text: string, group: 'confirmed' | 'needs-answer') => {
      setChecklist((prev) => [
        ...prev,
        {
          id: `custom:${Date.now()}:${prev.length}`,
          text,
          checked: false,
          group,
          category: group === 'confirmed' ? 'deliverable' : 'decision',
        },
      ]);
      setHasEdits(true);
    },
    [],
  );

  const handleRemoveChecklist = useCallback((id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
    setHasEdits(true);
  }, []);

  // Questions handlers
  const handleToggleAsked = useCallback((id: string) => {
    setAskedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setHasEdits(true);
  }, []);

  const handleEditQuestion = useCallback((id: string, nextText: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, question: nextText } : q)),
    );
    setHasEdits(true);
  }, []);

  // Requirement DNA handlers
  const handleChangeReqTracking = useCallback(
    (cardId: string, next: RequirementTracking) => {
      setReqTracking((prev) => {
        const updated = new Map(prev);
        updated.set(cardId, next);
        return updated;
      });
      setHasEdits(true);
    },
    [],
  );

  const handleAddSuggestedQuestion = useCallback(
    (decisionText: string, sourceCard: RequirementCard) => {
      if (addedSuggestedTexts.has(decisionText)) return;
      const quotePart = sourceCard.quote ? `Regarding "${sourceCard.quote}": ` : '';
      const q: QuestionItem = {
        id: `suggested:${sourceCard.reqCode}:${addedSuggestedTexts.size}`,
        priority: 2,
        topic: sourceCard.topic,
        question: `${quotePart}could you confirm ${decisionText.charAt(0).toLowerCase() + decisionText.slice(1)}?`,
        findingIds: [sourceCard.findingId],
        quotes: sourceCard.quote ? [sourceCard.quote] : [],
        reason: 'Suggested common decision prompt (not stated by client).',
        suggested: true,
      };
      setQuestions((prev) => {
        const firstP2OrLowerIdx = prev.findIndex((item) => item.priority >= 2);
        if (firstP2OrLowerIdx === -1) return [...prev, q];
        return [
          ...prev.slice(0, firstP2OrLowerIdx),
          q,
          ...prev.slice(firstP2OrLowerIdx),
        ];
      });
      setAddedSuggestedTexts((prev) => {
        const next = new Set(prev);
        next.add(decisionText);
        return next;
      });
      setHasEdits(true);
      showToast('Added suggested prompt to Questions');
    },
    [addedSuggestedTexts, showToast],
  );

  const requirementCards = useMemo(
    () => (analysis ? buildRequirementCards(analysis.findings) : []),
    [analysis],
  );

  const readinessReport = useMemo(
    () => (analysis ? buildReadinessReport(analysis.findings) : null),
    [analysis],
  );

  const activeBriefState = useMemo(() => {
    if (briefState) return briefState;
    if (analysis) return briefStateFromAnalysis(analysis);
    return null;
  }, [analysis, briefState]);

  const fullMarkdown = useMemo(() => {
    if (!analysis || !activeBriefState) return '';
    return exportFullMarkdown(analysis, activeBriefState, checklist, questions);
  }, [analysis, activeBriefState, checklist, questions]);

  const fullPlainText = useMemo(() => {
    if (!analysis || !activeBriefState) return '';
    return exportFullPlainText(analysis, activeBriefState, checklist, questions);
  }, [analysis, activeBriefState, checklist, questions]);

  const activeFindingId = hoveredFindingId ?? selectedFindingId;
  const activeFinding = useMemo(
    () => analysis?.findings.find((f) => f.id === activeFindingId) ?? null,
    [analysis, activeFindingId],
  );

  const tabs = useMemo(
    () => [
      {
        id: 'review' as const,
        label: 'Review',
        count: analysis?.counts.total ?? 0,
        Icon: ClipboardList,
      },
      {
        id: 'requirements' as const,
        label: 'Requirements',
        count: requirementCards.filter((c) => c.label === 'confirmed').length,
        Icon: Layers,
      },
      {
        id: 'brief' as const,
        label: 'Brief',
        count: 5,
        Icon: FileCheck2,
      },
      {
        id: 'checklist' as const,
        label: 'Checklist',
        count: checklist.length,
        Icon: CheckSquare,
      },
      {
        id: 'questions' as const,
        label: 'Questions',
        count: questions.length,
        Icon: MessageSquareMore,
      },
      {
        id: 'confirmation' as const,
        label: 'Confirm Sheet',
        count: analysis?.counts.confirmed ?? 0,
        Icon: ClipboardCheck,
      },
    ],
    [analysis, checklist.length, questions.length, requirementCards],
  );

  const handleExportMd = useCallback(() => {
    if (!fullMarkdown) return;
    downloadFile('briefready-brief.md', fullMarkdown, 'text/markdown;charset=utf-8');
    showToast('Exported briefready-brief.md');
  }, [fullMarkdown, showToast]);

  const handleExportTxt = useCallback(() => {
    if (!fullPlainText) return;
    downloadFile('briefready-brief.txt', fullPlainText, 'text/plain;charset=utf-8');
    showToast('Exported briefready-brief.txt');
  }, [fullPlainText, showToast]);

  const handleCopyAll = useCallback(async () => {
    if (!fullMarkdown) return;
    await copyTextWithFallback(fullMarkdown);
    showToast('All sections copied to clipboard');
  }, [fullMarkdown, showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-desk-bg text-desk-ink pb-16 sm:pb-0">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenExplainer={() => setExplainerOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onLogoClick={() => {
          if (analysis) requestClear();
        }}
      />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        {!analysis || !activeBriefState ? (
          <div className="space-y-8">
            <EmptyState />
            <InputPanel
              value={rawInput}
              onChange={(next) => {
                setRawInput(next);
                if (validationError) setValidationError(null);
              }}
              onReview={() => commitAnalysis(rawInput)}
              onSelectSample={handleSelectSample}
              onClear={executeClear}
              validationError={validationError}
            />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Workspace top bar with Clarity Meter + actions */}
            <div className="no-print flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-desk-ink">
                    Evidence Review
                  </h1>
                  <p className="text-xs text-desk-secondary tabular-nums">
                    Deterministic rule analysis · {analysis.durationMs.toFixed(1)} ms in browser
                  </p>
                </div>
                <ClarityMeter counts={analysis.counts} />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs text-desk-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipAnimation}
                    onChange={(e) => setSkipAnimation(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[var(--brand-primary)]"
                  />
                  <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.5} aria-hidden="true" />
                  <span>Skip animation</span>
                </label>

                <CopyButton
                  text={fullMarkdown}
                  label="Copy all"
                  size="sm"
                  onCopied={showToast}
                />

                <button
                  type="button"
                  onClick={handleExportMd}
                  className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  .md
                </button>

                <button
                  type="button"
                  onClick={handleExportTxt}
                  className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  .txt
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Print
                </button>

                <button
                  type="button"
                  onClick={() => requestRerun()}
                  className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Re-run
                </button>

                <button
                  type="button"
                  onClick={requestClear}
                  className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <Legend />

            {/* Print-only structured brief header */}
            <div className="print-only space-y-4 border-b border-black pb-4">
              <h1 className="font-display text-2xl font-bold">
                BriefReady — Project Brief &amp; Confirmation
              </h1>
              <p className="text-xs">
                Settled points: {analysis.brief.settledCount} of {analysis.brief.totalPoints} ·
                Client quotes preserved verbatim. Unresolved fields remain &ldquo;To be confirmed&rdquo;.
              </p>
            </div>

            {/* 12-column Evidence Desk split with SVG Evidence Threads */}
            <div
              ref={deskGridRef}
              className="relative grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
              {activeTab === 'review' && (
                <EvidenceThreads
                  containerRef={deskGridRef}
                  activeFinding={activeFinding}
                  markRefs={markRefs}
                  rowRefs={rowRefs}
                  gapRef={gapRef}
                />
              )}

              <div className="lg:col-span-5 lg:sticky lg:top-20 no-print">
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
                    requestRerun(nextText);
                  }}
                  registerMarkRef={registerMarkRef}
                  registerGapRef={registerGapRef}
                  revealedCount={revealedCount}
                />
              </div>

              <section
                aria-label="Structured review and outputs"
                className="lg:col-span-7 rounded-2xl border border-desk-border bg-desk-surface desk-shadow overflow-hidden"
              >
                <div
                  role="tablist"
                  aria-label="BriefReady workspace views"
                  className="no-print flex overflow-x-auto sm:flex-wrap border-b border-desk-border bg-desk-paper px-3 pt-2 gap-1"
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
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-t-xl border-b-2 px-2.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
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

                <div className="p-4 sm:p-6">
                  {activeTab === 'review' && (
                    <div
                      role="tabpanel"
                      id="panel-review"
                      aria-labelledby="tab-review"
                      className="space-y-5"
                    >
                      {readinessReport && <ReadinessRadar report={readinessReport} />}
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

                  {activeTab === 'requirements' && (
                    <div
                      role="tabpanel"
                      id="panel-requirements"
                      aria-labelledby="tab-requirements"
                    >
                      <RequirementCards
                        cards={requirementCards}
                        tracking={reqTracking}
                        addedSuggestedTexts={addedSuggestedTexts}
                        onChangeTracking={handleChangeReqTracking}
                        onAddSuggestedQuestion={handleAddSuggestedQuestion}
                        onJumpToFinding={handleJumpToFinding}
                      />
                    </div>
                  )}

                  {activeTab === 'brief' && (
                    <div role="tabpanel" id="panel-brief" aria-labelledby="tab-brief">
                      <BriefEditor
                        analysis={analysis}
                        briefState={activeBriefState}
                        onChangeField={handleBriefChange}
                        onResetField={handleBriefResetField}
                        onCopied={showToast}
                      />
                    </div>
                  )}

                  {activeTab === 'checklist' && (
                    <div role="tabpanel" id="panel-checklist" aria-labelledby="tab-checklist">
                      <ChecklistEditor
                        items={checklist}
                        onToggle={handleToggleChecklist}
                        onEdit={handleEditChecklist}
                        onAdd={handleAddChecklist}
                        onRemove={handleRemoveChecklist}
                        onCopied={showToast}
                      />
                    </div>
                  )}

                  {activeTab === 'questions' && (
                    <div role="tabpanel" id="panel-questions" aria-labelledby="tab-questions">
                      <QuestionsPanel
                        questions={questions}
                        askedIds={askedIds}
                        tone={messageTone}
                        onChangeTone={setMessageTone}
                        onToggleAsked={handleToggleAsked}
                        onEditQuestion={handleEditQuestion}
                        onJumpToFinding={handleJumpToFinding}
                        onCopied={showToast}
                      />
                    </div>
                  )}

                  {activeTab === 'confirmation' && (
                    <div
                      role="tabpanel"
                      id="panel-confirmation"
                      aria-labelledby="tab-confirmation"
                    >
                      <ConfirmationSheet
                        findings={analysis.findings}
                        questions={questions}
                        onCopied={showToast}
                        onExportMd={(filename, content) => {
                          downloadFile(filename, content, 'text/markdown;charset=utf-8');
                          showToast(`Exported ${filename}`);
                        }}
                      />
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Sticky mobile bottom action bar (360px support) */}
      {analysis && (
        <div
          aria-label="Mobile quick actions"
          className="no-print sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-desk-border bg-desk-surface/95 px-3 py-2.5 backdrop-blur-md flex items-center justify-between gap-2"
        >
          <CopyButton
            text={fullMarkdown}
            label="Copy all"
            ariaLabel="Copy all (mobile)"
            size="sm"
            onCopied={showToast}
            className="flex-1 justify-center"
          />
          <button
            type="button"
            onClick={handleExportMd}
            aria-label="Export Markdown (mobile)"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-desk-border bg-desk-paper px-3 py-1.5 text-xs font-medium text-desk-ink"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            .md
          </button>
          <button
            type="button"
            onClick={requestClear}
            aria-label="Clear workspace (mobile)"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-desk-border bg-desk-paper px-3 py-1.5 text-xs font-medium text-desk-secondary"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      )}

      <Footer onOpenExplainer={() => setExplainerOpen(true)} />
      <Suspense fallback={null}>
        {explainerOpen && (
          <ExplainerModal open={explainerOpen} onClose={() => setExplainerOpen(false)} />
        )}
        {shortcutsOpen && (
          <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        )}
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          hasAnalysis={Boolean(analysis)}
          theme={theme}
          skipRevealAnimation={skipAnimation}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onToggleSkipAnimation={() => setSkipAnimation((v) => !v)}
          onLoadSample={handleSelectSample}
          onSwitchTab={setActiveTab}
          onRerun={() => requestRerun()}
          onCopyAll={() => void handleCopyAll()}
          onExportMd={handleExportMd}
          onExportTxt={handleExportTxt}
          onPrint={() => window.print()}
          onClear={requestClear}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      </Suspense>
      <ConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction?.kind === 'clear'
            ? 'Clear workspace and discard edits?'
            : 'Re-run review and overwrite edits?'
        }
        description={
          pendingAction?.kind === 'clear'
            ? 'You have edited outputs or tracking notes. Clearing will reset everything.'
            : 'Re-running the analyzer regenerates the brief, checklist, requirements, and questions from the original text and replaces manual edits.'
        }
        confirmLabel={pendingAction?.kind === 'clear' ? 'Discard & clear' : 'Overwrite & re-run'}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction?.kind === 'clear') {
            executeClear();
          } else if (pendingAction?.kind === 'rerun') {
            const text = pendingAction.text;
            setPendingAction(null);
            commitAnalysis(text);
          }
        }}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
