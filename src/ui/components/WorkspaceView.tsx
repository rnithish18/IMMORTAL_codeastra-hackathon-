import type { RefObject } from 'react';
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
import { type EditableBriefState } from '../../engine/export';
import type {
  Analysis,
  Category,
  ChecklistItem,
  Finding,
  MessageTone,
  QuestionItem,
  ReadinessReport,
  RequirementCard,
} from '../../engine/types';
import { BriefEditor } from './BriefEditor';
import { ChecklistEditor } from './ChecklistEditor';
import { ClarityMeter } from './ClarityMeter';
import { ConfirmationSheet } from './ConfirmationSheet';
import { CopyButton } from './CopyButton';
import { EvidenceThreads } from './EvidenceThreads';
import { Legend } from './Legend';
import { OriginalPane, type OriginalViewMode } from './OriginalPane';
import { QuestionsPanel } from './QuestionsPanel';
import { ReadinessRadar } from './ReadinessRadar';
import { RequirementCards, type RequirementTracking } from './RequirementCards';
import { ReviewTable, type LabelFilter } from './ReviewTable';

export type WorkspaceTab =
  | 'review'
  | 'requirements'
  | 'brief'
  | 'checklist'
  | 'questions'
  | 'confirmation';

interface WorkspaceViewProps {
  analysis: Analysis;
  activeBriefState: EditableBriefState;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  filter: LabelFilter;
  onChangeFilter: (f: LabelFilter) => void;
  skipAnimation: boolean;
  onToggleSkipAnimation: (next: boolean) => void;
  fullMarkdown: string;
  onShowToast: (msg: string) => void;
  onExportMd: () => void;
  onExportTxt: () => void;
  onDownloadFile: (filename: string, content: string, mimeType: string) => void;
  onRequestRerun: (textOverride?: string) => void;
  onRequestClear: () => void;
  deskGridRef: RefObject<HTMLDivElement>;
  activeFinding: Finding | null;
  activeFindingId: string | null;
  selectedFindingId: string | null;
  markRefs: RefObject<Map<string, HTMLElement>>;
  rowRefs: RefObject<Map<string, HTMLElement>>;
  gapRef: RefObject<HTMLElement>;
  onSelectFinding: (id: string) => void;
  onHoverFinding: (id: string | null) => void;
  onUpdateOriginal: (nextText: string) => void;
  registerMarkRef: (id: string, el: HTMLElement | null) => void;
  registerRowRef: (id: string, el: HTMLElement | null) => void;
  registerGapRef: (el: HTMLElement | null) => void;
  revealedCount: number | null;
  readinessReport: ReadinessReport | null;
  requirementCards: readonly RequirementCard[];
  reqTracking: ReadonlyMap<string, RequirementTracking>;
  addedSuggestedTexts: ReadonlySet<string>;
  onChangeReqTracking: (cardId: string, next: RequirementTracking) => void;
  onAddSuggestedQuestion: (decisionText: string, card: RequirementCard) => void;
  onJumpToFinding: (findingId: string) => void;
  onBriefChange: (field: keyof EditableBriefState, value: string) => void;
  onBriefResetField: (field: keyof EditableBriefState) => void;
  checklist: readonly ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  onEditChecklist: (id: string, text: string) => void;
  onAddChecklist: (text: string, group: 'confirmed' | 'needs-answer') => void;
  onRemoveChecklist: (id: string) => void;
  questions: readonly QuestionItem[];
  askedIds: ReadonlySet<string>;
  messageTone: MessageTone;
  onChangeTone: (tone: MessageTone) => void;
  onToggleAsked: (id: string) => void;
  onEditQuestion: (id: string, nextText: string) => void;
  viewMode: OriginalViewMode;
  onChangeViewMode: (mode: OriginalViewMode) => void;
  focusedQuestionId: string | null;
  onAskMissingFinding: (finding: Finding) => void;
  onAddUserOverride?: (params: {
    start: number;
    end: number;
    quote: string;
    label: 'confirmed' | 'unclear';
    category: Category;
    topic: string;
  }) => void;
  onDemoteFinding?: (findingId: string) => void;
  onDismissFinding?: (findingId: string) => void;
  canUndoOverride?: boolean;
  onUndoOverride?: () => void;
}

export function WorkspaceView({
  analysis,
  activeBriefState,
  activeTab,
  onChangeTab,
  filter,
  onChangeFilter,
  skipAnimation,
  onToggleSkipAnimation,
  fullMarkdown,
  onShowToast,
  onExportMd,
  onExportTxt,
  onDownloadFile,
  onRequestRerun,
  onRequestClear,
  deskGridRef,
  activeFinding,
  activeFindingId,
  selectedFindingId,
  markRefs,
  rowRefs,
  gapRef,
  onSelectFinding,
  onHoverFinding,
  onUpdateOriginal,
  registerMarkRef,
  registerRowRef,
  registerGapRef,
  revealedCount,
  readinessReport,
  requirementCards,
  reqTracking,
  addedSuggestedTexts,
  onChangeReqTracking,
  onAddSuggestedQuestion,
  onJumpToFinding,
  onBriefChange,
  onBriefResetField,
  checklist,
  onToggleChecklist,
  onEditChecklist,
  onAddChecklist,
  onRemoveChecklist,
  questions,
  askedIds,
  messageTone,
  onChangeTone,
  onToggleAsked,
  onEditQuestion,
  viewMode,
  onChangeViewMode,
  focusedQuestionId,
  onAskMissingFinding,
  onAddUserOverride,
  onDemoteFinding,
  onDismissFinding,
  canUndoOverride = false,
  onUndoOverride,
}: WorkspaceViewProps) {
  const tabs = [
    {
      id: 'review' as const,
      label: 'Review',
      count: analysis.counts.total,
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
      count: analysis.counts.confirmed,
      Icon: ClipboardCheck,
    },
  ];

  return (
    <div className="space-y-5">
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
              onChange={(e) => onToggleSkipAnimation(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--brand-primary)]"
            />
            <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.5} aria-hidden="true" />
            <span>Skip animation</span>
          </label>

          <CopyButton text={fullMarkdown} label="Copy all" size="sm" onCopied={onShowToast} />

          <button
            type="button"
            onClick={onExportMd}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            .md
          </button>

          <button
            type="button"
            onClick={onExportTxt}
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
            onClick={() => onRequestRerun()}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Re-run
          </button>

          <button
            type="button"
            onClick={onRequestClear}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      <Legend />

      <div className="print-only space-y-4 border-b border-black pb-4">
        <h1 className="font-display text-2xl font-bold">
          BriefReady — Project Brief &amp; Confirmation
        </h1>
        <p className="text-xs">
          Settled points: {analysis.brief.settledCount} of {analysis.brief.totalPoints} · Client
          quotes preserved verbatim. Unresolved fields remain &ldquo;To be confirmed&rdquo;.
        </p>
      </div>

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
            onSelectFinding={onSelectFinding}
            onHoverFinding={onHoverFinding}
            onUpdateAndReanalyze={onUpdateOriginal}
            registerMarkRef={registerMarkRef}
            registerGapRef={registerGapRef}
            revealedCount={revealedCount}
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
            onAskMissingFinding={onAskMissingFinding}
            onAddUserOverride={onAddUserOverride}
            onIgnoreFinding={onDismissFinding}
          />
        </div>

        <section
          aria-label="Structured review and outputs"
          className="min-w-0 lg:col-span-7 rounded-2xl border border-desk-border bg-desk-surface desk-shadow overflow-hidden"
        >
          <div
            role="tablist"
            aria-label="BriefReady workspace views"
            className="no-print flex flex-wrap border-b border-desk-border bg-desk-paper px-3 pt-2 gap-1"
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
                  onClick={() => onChangeTab(tab.id)}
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
                  onChangeFilter={onChangeFilter}
                  activeFindingId={activeFindingId}
                  selectedFindingId={selectedFindingId}
                  onSelectFinding={onSelectFinding}
                  onHoverFinding={onHoverFinding}
                  registerRowRef={registerRowRef}
                  onDemoteFinding={onDemoteFinding}
                  onDismissFinding={onDismissFinding}
                  canUndoOverride={canUndoOverride}
                  onUndoOverride={onUndoOverride}
                />
              </div>
            )}

            {activeTab === 'requirements' && (
              <div role="tabpanel" id="panel-requirements" aria-labelledby="tab-requirements">
                <RequirementCards
                  cards={requirementCards}
                  findings={analysis.findings}
                  tracking={reqTracking}
                  addedSuggestedTexts={addedSuggestedTexts}
                  onChangeTracking={onChangeReqTracking}
                  onAddSuggestedQuestion={onAddSuggestedQuestion}
                  onJumpToFinding={onJumpToFinding}
                />
              </div>
            )}

            {activeTab === 'brief' && (
              <div role="tabpanel" id="panel-brief" aria-labelledby="tab-brief">
                <BriefEditor
                  analysis={analysis}
                  briefState={activeBriefState}
                  onChangeField={onBriefChange}
                  onResetField={onBriefResetField}
                  onCopied={onShowToast}
                  p1Total={questions.filter((q) => q.priority === 1).length}
                  p1AskedCount={
                    questions.filter((q) => q.priority === 1 && askedIds.has(q.id)).length
                  }
                />
              </div>
            )}

            {activeTab === 'checklist' && (
              <div role="tabpanel" id="panel-checklist" aria-labelledby="tab-checklist">
                <ChecklistEditor
                  items={checklist}
                  onToggle={onToggleChecklist}
                  onEdit={onEditChecklist}
                  onAdd={onAddChecklist}
                  onRemove={onRemoveChecklist}
                  onCopied={onShowToast}
                />
              </div>
            )}

            {activeTab === 'questions' && (
              <div role="tabpanel" id="panel-questions" aria-labelledby="tab-questions">
                <QuestionsPanel
                  questions={questions}
                  askedIds={askedIds}
                  tone={messageTone}
                  onChangeTone={onChangeTone}
                  onToggleAsked={onToggleAsked}
                  onEditQuestion={onEditQuestion}
                  onJumpToFinding={onJumpToFinding}
                  onCopied={onShowToast}
                  focusedQuestionId={focusedQuestionId}
                />
              </div>
            )}

            {activeTab === 'confirmation' && (
              <div role="tabpanel" id="panel-confirmation" aria-labelledby="tab-confirmation">
                <ConfirmationSheet
                  findings={analysis.findings}
                  questions={questions}
                  onCopied={onShowToast}
                  onExportMd={(filename, content) => {
                    onDownloadFile(filename, content, 'text/markdown;charset=utf-8');
                    onShowToast(`Exported ${filename}`);
                  }}
                  onExportHtml={(filename, content) => {
                    onDownloadFile(filename, content, 'text/html;charset=utf-8');
                    onShowToast(`Downloaded ${filename}`);
                  }}
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
