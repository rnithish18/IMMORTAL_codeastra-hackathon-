import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import type { EditableBriefState } from '../engine/export';
import type { UserOverride } from '../engine/overrides';
import type {
  Analysis,
  Category,
  ChecklistItem,
  Finding,
  MessageTone,
  QuestionItem,
  RequirementCard,
} from '../engine/types';
import { ConfirmModal } from './components/ConfirmModal';
import { CopyButton } from './components/CopyButton';
import { EmptyState } from './components/EmptyState';
import { Footer } from './components/Footer';
import { Header, type TextSizeOption } from './components/Header';
import { InputPanel } from './components/InputPanel';
import type { OriginalViewMode } from './components/OriginalPane';
import { type RequirementTracking } from './components/RequirementCards';
import { type LabelFilter } from './components/ReviewTable';
import { Toast, type ToastItem } from './components/Toast';
import type { WorkspaceTab } from './components/WorkspaceView';
import { copyTextWithFallback } from './utils/clipboard';
import {
  clearCustomWords,
  loadCustomWords,
  saveCustomWords,
} from './utils/customDictionary';
import { sharedPrivacyMonitor, type PrivacySnapshot } from './utils/privacyMonitor';

type WorkspaceBundle = typeof import('../engine/workspaceBundle');

const WorkspaceView = lazy(() =>
  import('./components/WorkspaceView').then((m) => ({ default: m.WorkspaceView })),
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);
const ExplainerModal = lazy(() =>
  import('./components/ExplainerModal').then((m) => ({ default: m.ExplainerModal })),
);
const ShortcutsDialog = lazy(() =>
  import('./components/ShortcutsDialog').then((m) => ({ default: m.ShortcutsDialog })),
);
const MyWordsModal = lazy(() =>
  import('./components/MyWordsModal').then((m) => ({ default: m.MyWordsModal })),
);

function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" aria-label="Preparing workspace" className="space-y-4 animate-pulse">
      <div className="h-14 rounded-xl bg-desk-muted" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 h-64 rounded-2xl bg-desk-muted" />
        <div className="lg:col-span-7 h-96 rounded-2xl bg-desk-muted" />
      </div>
    </div>
  );
}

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

function getInitialTextSize(): TextSizeOption {
  if (typeof window === 'undefined') return 'default';
  try {
    const stored =
      typeof window.localStorage?.getItem === 'function'
        ? window.localStorage.getItem('briefready-text-size')
        : null;
    if (stored === 'comfortable' || stored === 'large' || stored === 'default') return stored;
  } catch {
    // Ignore
  }
  return 'default';
}

function getInitialHighContrast(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      typeof window.localStorage?.getItem === 'function' &&
      window.localStorage.getItem('briefready-high-contrast') === 'true'
    );
  } catch {
    return false;
  }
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
  const [textSize, setTextSize] = useState<TextSizeOption>(getInitialTextSize);
  const [highContrast, setHighContrast] = useState<boolean>(getInitialHighContrast);
  const [customWords, setCustomWords] = useState<string[]>(() => loadCustomWords());
  const [myWordsOpen, setMyWordsOpen] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [engineBundle, setEngineBundle] = useState<WorkspaceBundle | null>(null);
  const [baseAnalysis, setBaseAnalysis] = useState<Analysis | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [overrides, setOverrides] = useState<UserOverride[]>([]);
  const [overrideHistory, setOverrideHistory] = useState<UserOverride[][]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('review');
  const [viewMode, setViewMode] = useState<OriginalViewMode>('wrote');
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(null);
  const [filter, setFilter] = useState<LabelFilter>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [hoveredFindingId, setHoveredFindingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [privacySnapshot, setPrivacySnapshot] = useState<PrivacySnapshot>(() =>
    sharedPrivacyMonitor.getSnapshot(),
  );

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
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [updateReady, setUpdateReady] = useState<(() => Promise<void>) | null>(null);

  const deskGridRef = useRef<HTMLDivElement | null>(null);
  const markRefs = useRef<Map<string, HTMLElement>>(new Map());
  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
  const gapRef = useRef<HTMLElement | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const nextToastIdRef = useRef(1);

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
    const root = document.documentElement;
    if (skipAnimation) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
    try {
      if (typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('briefready-skip-anim', String(skipAnimation));
      }
    } catch {
      // Ignore
    }
  }, [skipAnimation]);

  useEffect(() => {
    const root = document.documentElement;
    if (textSize === 'default') {
      delete root.dataset.textSize;
    } else {
      root.dataset.textSize = textSize;
    }
    try {
      if (typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('briefready-text-size', textSize);
      }
    } catch {
      // Ignore
    }
  }, [textSize]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    try {
      if (typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('briefready-high-contrast', String(highContrast));
      }
    } catch {
      // Ignore
    }
  }, [highContrast]);

  const dismissToast = useCallback((id: number) => {
    const t = toastTimersRef.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      const id = nextToastIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message: msg }]);
      const t = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 2800);
      toastTimersRef.current.set(id, t);
    },
    [],
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const t of timers.values()) {
        window.clearTimeout(t);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const detach = sharedPrivacyMonitor.attach();
    const unsub = sharedPrivacyMonitor.subscribe(setPrivacySnapshot);
    return () => {
      unsub();
      detach();
    };
  }, []);

  // Register installable offline Service Worker only after browser is idle (non-blocking)
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      import.meta.env.VITEST ||
      !('serviceWorker' in navigator)
    ) {
      return;
    }
    let cancelled = false;
    const registerWhenIdle = () => {
      if (cancelled) return;
      void import('virtual:pwa-register')
        .then(({ registerSW }) => {
          if (cancelled) return;
          const updateSW = registerSW({
            immediate: true,
            onNeedRefresh() {
              setUpdateReady(() => () => updateSW(true));
            },
          });
        })
        .catch(() => {
          // Ignore environments without SW registration
        });
    };

    const timer = window.setTimeout(() => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(registerWhenIdle, { timeout: 2000 });
      } else {
        registerWhenIdle();
      }
    }, 9000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Global keyboard shortcuts (Ctrl/Cmd+K palette, '?' shortcuts, 'F' Fog/Fact lens)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (!isEditable && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (
        !isEditable &&
        e.key.toLowerCase() === 'f' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        analysis &&
        !explainerOpen &&
        !shortcutsOpen &&
        !paletteOpen
      ) {
        e.preventDefault();
        setViewMode((prev) => (prev === 'wrote' ? 'settled' : 'wrote'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [analysis, explainerOpen, shortcutsOpen, paletteOpen]);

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
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  const commitAnalysis = useCallback(
    async (
      textToAnalyze: string,
      preserveOverrides = true,
      initialViewMode: OriginalViewMode = 'wrote',
    ) => {
      if (!textToAnalyze.trim()) {
        setValidationError('Paste a client message or pick a sample request first.');
        return;
      }
      setValidationError(null);
      sharedPrivacyMonitor.markActivityStarted();
      const bundle = engineBundle ?? (await import('../engine/workspaceBundle'));
      if (!engineBundle) {
        setEngineBundle(bundle);
      }
      const rawResult = bundle.analyze(textToAnalyze, { customVagueTerms: customWords });
      const prevOverrides = preserveOverrides && overrides.length > 0 ? overrides : [];
      const applied =
        prevOverrides.length > 0
          ? bundle.applyUserOverrides(rawResult, prevOverrides)
          : { analysis: rawResult, activeOverrides: [], droppedCount: 0 };

      setBaseAnalysis(rawResult);
      setOverrides(applied.activeOverrides);
      if (prevOverrides.length === 0) {
        setOverrideHistory([]);
      }
      if (applied.droppedCount > 0) {
        showToast(
          `Kept matching corrections; dropped ${applied.droppedCount} that no longer matched the edited text.`,
        );
      }

      const result = applied.analysis;
      setAnalysis(result);
      setBriefState(bundle.briefStateFromAnalysis(result));
      setChecklist(result.checklist);
      setQuestions(result.questions);
      setAskedIds(new Set());
      setReqTracking(new Map());
      setAddedSuggestedTexts(new Set());
      setHasEdits(false);
      setSelectedFindingId(null);
      setHoveredFindingId(null);
      setFocusedQuestionId(null);
      setViewMode(initialViewMode);
      setFilter('all');
      setActiveTab('review');

      const spannedCount = result.findings.filter((f) => f.label !== 'missing').length;
      startRevealAnimation(spannedCount);
    },
    [customWords, engineBundle, overrides, showToast, startRevealAnimation],
  );

  const handleUpdateCustomWords = useCallback(
    (nextWords: string[]) => {
      setCustomWords(nextWords);
      saveCustomWords(nextWords);
      if (baseAnalysis && engineBundle) {
        const rawResult = engineBundle.analyze(baseAnalysis.input, {
          customVagueTerms: nextWords,
        });
        const applied = engineBundle.applyUserOverrides(rawResult, overrides);
        setBaseAnalysis(rawResult);
        setOverrides(applied.activeOverrides);
        setAnalysis(applied.analysis);
        setBriefState(engineBundle.briefStateFromAnalysis(applied.analysis));
        setChecklist(applied.analysis.checklist);
        setQuestions(applied.analysis.questions);
      }
    },
    [baseAnalysis, engineBundle, overrides],
  );

  const handleClearCustomWords = useCallback(() => {
    clearCustomWords();
    handleUpdateCustomWords([]);
    showToast('Cleared personal dictionary.');
  }, [handleUpdateCustomWords, showToast]);

  const handleTryGoldenExample = useCallback(() => {
    const goldenText = 'Build a modern website quickly';
    setRawInput(goldenText);
    setValidationError(null);
    void commitAnalysis(goldenText, false, 'settled');
    showToast('Golden example loaded in What’s settled view');
  }, [commitAnalysis, showToast]);

  const commitOverrides = useCallback(
    (nextOverrides: UserOverride[], pushHistory: boolean) => {
      if (!baseAnalysis || !engineBundle) return;
      if (pushHistory) {
        setOverrideHistory((prev) => [...prev, overrides]);
      }
      const applied = engineBundle.applyUserOverrides(baseAnalysis, nextOverrides);
      setOverrides(applied.activeOverrides);
      setAnalysis(applied.analysis);
      setBriefState(engineBundle.briefStateFromAnalysis(applied.analysis));
      setChecklist(applied.analysis.checklist);
      setQuestions(applied.analysis.questions);
    },
    [baseAnalysis, engineBundle, overrides],
  );

  const handleAddUserOverride = useCallback(
    (params: {
      start: number;
      end: number;
      quote: string;
      label: 'confirmed' | 'unclear';
      category: Category;
      topic: string;
    }) => {
      const next: UserOverride = {
        kind: 'add',
        id: `user:${params.label}:${params.start}:${params.end}:${Date.now()}`,
        start: params.start,
        end: params.end,
        quote: params.quote,
        label: params.label,
        category: params.category,
        topic: params.topic,
      };
      commitOverrides([...overrides, next], true);
      showToast(
        params.label === 'confirmed'
          ? 'Marked as Confirmed requirement.'
          : 'Marked as Unclear for clarification.',
      );
    },
    [commitOverrides, overrides, showToast],
  );

  const handleDemoteFinding = useCallback(
    (findingId: string) => {
      const next: UserOverride = {
        kind: 'demote',
        id: `demote:${findingId}:${Date.now()}`,
        targetFindingId: findingId,
      };
      commitOverrides([...overrides, next], true);
      showToast('Demoted finding to Unclear.');
    },
    [commitOverrides, overrides, showToast],
  );

  const handleDismissFinding = useCallback(
    (findingId: string) => {
      // If dismissing a user-added finding directly, remove its add override
      const matchingAdd = overrides.find((o) => o.kind === 'add' && o.id === findingId);
      if (matchingAdd) {
        commitOverrides(
          overrides.filter((o) => o.id !== findingId),
          true,
        );
      } else {
        const next: UserOverride = {
          kind: 'dismiss',
          id: `dismiss:${findingId}:${Date.now()}`,
          targetFindingId: findingId,
        };
        commitOverrides([...overrides, next], true);
      }
      showToast('Finding dismissed.');
    },
    [commitOverrides, overrides, showToast],
  );

  const handleUndoOverride = useCallback(() => {
    if (overrideHistory.length === 0) return;
    const prev = overrideHistory[overrideHistory.length - 1]!;
    setOverrideHistory((h) => h.slice(0, -1));
    commitOverrides(prev, false);
    showToast('Last correction undone.');
  }, [commitOverrides, overrideHistory, showToast]);

  const executeClear = useCallback(() => {
    setRawInput('');
    setBaseAnalysis(null);
    setAnalysis(null);
    setOverrides([]);
    setOverrideHistory([]);
    setBriefState(null);
    setChecklist([]);
    setQuestions([]);
    setAskedIds(new Set());
    setReqTracking(new Map());
    setAddedSuggestedTexts(new Set());
    setHasEdits(false);
    setSelectedFindingId(null);
    setHoveredFindingId(null);
    setFocusedQuestionId(null);
    setViewMode('wrote');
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
      void commitAnalysis(targetText);
    },
    [hasEdits, rawInput, commitAnalysis],
  );

  const handleSelectSample = useCallback(
    (sampleText: string, sampleTitle: string) => {
      setRawInput(sampleText);
      setValidationError(null);
      void commitAnalysis(sampleText, false);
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
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    jumpTimerRef.current = window.setTimeout(() => {
      const rowEl = rowRefs.current.get(findingId);
      if (rowEl && typeof rowEl.scrollIntoView === 'function') {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 40);
  }, []);

  const handleAskMissingFinding = useCallback(
    (finding: Finding) => {
      const match =
        questions.find((q) => q.findingIds.includes(finding.id)) ??
        questions.find((q) => q.topic.toLowerCase() === finding.topic.toLowerCase()) ??
        null;
      setActiveTab('questions');
      setFocusedQuestionId(match ? match.id : null);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
      if (match) {
        focusTimerRef.current = window.setTimeout(() => setFocusedQuestionId(null), 2200);
      }
    },
    [questions],
  );

  const handleBriefChange = useCallback((field: keyof EditableBriefState, value: string) => {
    setBriefState((prev) => (prev ? { ...prev, [field]: value } : prev));
    setHasEdits(true);
  }, []);

  const handleBriefResetField = useCallback(
    (field: keyof EditableBriefState) => {
      if (!analysis || !engineBundle) return;
      const generated = engineBundle.briefStateFromAnalysis(analysis);
      setBriefState((prev) => (prev ? { ...prev, [field]: generated[field] } : prev));
    },
    [analysis, engineBundle],
  );

  const handleToggleChecklist = useCallback((id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
    setHasEdits(true);
  }, []);

  const handleEditChecklist = useCallback((id: string, text: string) => {
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, text } : item)));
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

  const handleChangeReqTracking = useCallback((cardId: string, next: RequirementTracking) => {
    setReqTracking((prev) => {
      const updated = new Map(prev);
      updated.set(cardId, next);
      return updated;
    });
    setHasEdits(true);
  }, []);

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
        return [...prev.slice(0, firstP2OrLowerIdx), q, ...prev.slice(firstP2OrLowerIdx)];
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
    () => (analysis && engineBundle ? engineBundle.buildRequirementCards(analysis.findings) : []),
    [analysis, engineBundle],
  );

  const readinessReport = useMemo(
    () => (analysis && engineBundle ? engineBundle.buildReadinessReport(analysis.findings) : null),
    [analysis, engineBundle],
  );

  const activeBriefState = useMemo(() => {
    if (briefState) return briefState;
    if (analysis && engineBundle) return engineBundle.briefStateFromAnalysis(analysis);
    return null;
  }, [analysis, briefState, engineBundle]);

  const fullMarkdown = useMemo(() => {
    if (!analysis || !activeBriefState || !engineBundle) return '';
    return engineBundle.exportFullMarkdown(analysis, activeBriefState, checklist, questions);
  }, [analysis, activeBriefState, checklist, questions, engineBundle]);

  const fullPlainText = useMemo(() => {
    if (!analysis || !activeBriefState || !engineBundle) return '';
    return engineBundle.exportFullPlainText(analysis, activeBriefState, checklist, questions);
  }, [analysis, activeBriefState, checklist, questions, engineBundle]);

  const activeFindingId = hoveredFindingId ?? selectedFindingId;
  const activeFinding = useMemo(
    () => analysis?.findings.find((f) => f.id === activeFindingId) ?? null,
    [analysis, activeFindingId],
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
        onOpenMyWords={() => setMyWordsOpen(true)}
        customWordsCount={customWords.length}
        textSize={textSize}
        onChangeTextSize={setTextSize}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((v) => !v)}
        reduceMotion={skipAnimation}
        onToggleReduceMotion={() => setSkipAnimation((v) => !v)}
        onLogoClick={() => {
          if (analysis) requestClear();
        }}
        privacySnapshot={privacySnapshot}
      />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        {!analysis || !activeBriefState ? (
          <div className="space-y-8">
            <EmptyState
              forceStaticDemo={skipAnimation}
              onTryDemoSample={() => {
                void import('../engine/samples').then(({ SAMPLE_REQUESTS }) => {
                  const demoSample = SAMPLE_REQUESTS[1] ?? SAMPLE_REQUESTS[0];
                  if (demoSample) handleSelectSample(demoSample.text, demoSample.title);
                });
              }}
            />
            <InputPanel
              value={rawInput}
              onChange={(next) => {
                setRawInput(next);
                if (next.length > 0) sharedPrivacyMonitor.markActivityStarted();
                if (validationError) setValidationError(null);
              }}
              onReview={() => void commitAnalysis(rawInput)}
              onSelectSample={handleSelectSample}
              onTryGoldenExample={handleTryGoldenExample}
              onClear={executeClear}
              validationError={validationError}
            />
          </div>
        ) : (
          <Suspense fallback={<WorkspaceSkeleton />}>
            <WorkspaceView
              analysis={analysis}
              activeBriefState={activeBriefState}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              filter={filter}
              onChangeFilter={setFilter}
              skipAnimation={skipAnimation}
              onToggleSkipAnimation={setSkipAnimation}
              fullMarkdown={fullMarkdown}
              onShowToast={showToast}
              onExportMd={handleExportMd}
              onExportTxt={handleExportTxt}
              onDownloadFile={downloadFile}
              onRequestRerun={requestRerun}
              onRequestClear={requestClear}
              deskGridRef={deskGridRef}
              activeFinding={activeFinding}
              activeFindingId={activeFindingId}
              selectedFindingId={selectedFindingId}
              markRefs={markRefs}
              rowRefs={rowRefs}
              gapRef={gapRef}
              onSelectFinding={handleSelectFinding}
              onHoverFinding={setHoveredFindingId}
              onUpdateOriginal={(nextText) => {
                setRawInput(nextText);
                requestRerun(nextText);
              }}
              registerMarkRef={registerMarkRef}
              registerRowRef={registerRowRef}
              registerGapRef={registerGapRef}
              revealedCount={revealedCount}
              readinessReport={readinessReport}
              requirementCards={requirementCards}
              reqTracking={reqTracking}
              addedSuggestedTexts={addedSuggestedTexts}
              onChangeReqTracking={handleChangeReqTracking}
              onAddSuggestedQuestion={handleAddSuggestedQuestion}
              onJumpToFinding={handleJumpToFinding}
              onBriefChange={handleBriefChange}
              onBriefResetField={handleBriefResetField}
              checklist={checklist}
              onToggleChecklist={handleToggleChecklist}
              onEditChecklist={handleEditChecklist}
              onAddChecklist={handleAddChecklist}
              onRemoveChecklist={handleRemoveChecklist}
              questions={questions}
              askedIds={askedIds}
              messageTone={messageTone}
              onChangeTone={setMessageTone}
              onToggleAsked={handleToggleAsked}
              onEditQuestion={handleEditQuestion}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              focusedQuestionId={focusedQuestionId}
              onAskMissingFinding={handleAskMissingFinding}
              onAddUserOverride={handleAddUserOverride}
              onDemoteFinding={handleDemoteFinding}
              onDismissFinding={handleDismissFinding}
              canUndoOverride={overrideHistory.length > 0}
              onUndoOverride={handleUndoOverride}
            />
          </Suspense>
        )}
      </main>

      {analysis && (
        <nav
          aria-label="Mobile quick actions"
          className="no-print sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-desk-border bg-desk-surface/95 px-3 py-2.5 flex items-center justify-between gap-2"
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
            aria-label="Export .md (mobile)"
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
        </nav>
      )}

      <Footer onOpenExplainer={() => setExplainerOpen(true)} />
      <Suspense fallback={null}>
        {explainerOpen && (
          <ExplainerModal open={explainerOpen} onClose={() => setExplainerOpen(false)} />
        )}
        {shortcutsOpen && (
          <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        )}
        {myWordsOpen && (
          <MyWordsModal
            open={myWordsOpen}
            words={customWords}
            onChangeWords={handleUpdateCustomWords}
            onClearAll={handleClearCustomWords}
            onClose={() => setMyWordsOpen(false)}
          />
        )}
        {paletteOpen && (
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
            onToggleViewMode={() => setViewMode((v) => (v === 'wrote' ? 'settled' : 'wrote'))}
            viewMode={viewMode}
          />
        )}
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
            void commitAnalysis(text);
          }
        }}
      />
      <Toast toasts={toasts} onDismiss={dismissToast} />
      {updateReady && (
        <div
          role="status"
          className="no-print fixed bottom-16 right-4 sm:bottom-4 z-50 flex items-center gap-3 rounded-xl border border-brand bg-desk-surface px-4 py-2.5 text-xs text-desk-ink desk-shadow"
        >
          <span>A newer offline version of BriefReady is ready.</span>
          <button
            type="button"
            onClick={() => void updateReady()}
            className="rounded-lg bg-brand px-2.5 py-1 font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Reload for the latest version
          </button>
          <button
            type="button"
            onClick={() => setUpdateReady(null)}
            aria-label="Dismiss update prompt"
            className="rounded border border-desk-border px-2 py-1 text-desk-secondary hover:bg-desk-muted"
          >
            Later
          </button>
        </div>
      )}
    </div>
  );
}
