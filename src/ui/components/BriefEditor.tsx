import { useState } from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Columns2,
  Redo2,
  RotateCcw,
  Stamp,
  Undo2,
} from 'lucide-react';
import { TO_BE_CONFIRMED } from '../../engine/brief';
import {
  exportBriefMarkdown,
  type EditableBriefState,
} from '../../engine/export';
import type { Analysis, BriefEntry } from '../../engine/types';
import { CopyButton } from './CopyButton';

interface BriefEditorProps {
  analysis: Analysis;
  briefState: EditableBriefState;
  onChangeField: (field: keyof EditableBriefState, value: string) => void;
  onResetField: (field: keyof EditableBriefState) => void;
  onCopied: (msg: string) => void;
  p1Total?: number;
  p1AskedCount?: number;
}

interface FieldConfig {
  key: keyof EditableBriefState;
  label: string;
  entry?: BriefEntry;
  generatedValue: string;
  isInitiallyConfirmed: boolean;
  helperText: string;
}

interface FieldHistory {
  past: string[];
  future: string[];
}

type HistoryMap = Partial<Record<keyof EditableBriefState, FieldHistory>>;

export function BriefEditor({
  analysis,
  briefState,
  onChangeField,
  onResetField,
  onCopied,
  p1Total = 0,
  p1AskedCount = 0,
}: BriefEditorProps) {
  const { brief } = analysis;
  const [showCompare, setShowCompare] = useState(false);
  const [splitPct, setSplitPct] = useState(48);
  const [history, setHistory] = useState<HistoryMap>({});

  const fields: FieldConfig[] = [
    {
      key: 'summary',
      label: 'Summary (Confirmed deliverables only)',
      generatedValue: brief.summary,
      isInitiallyConfirmed: brief.deliverables.isConfirmed,
      helperText: 'Generated exclusively from confirmed deliverable quotes.',
    },
    {
      key: 'deliverables',
      label: brief.deliverables.label,
      entry: brief.deliverables,
      generatedValue: brief.deliverables.value,
      isInitiallyConfirmed: brief.deliverables.isConfirmed,
      helperText: 'Only explicitly stated deliverables appear here.',
    },
    {
      key: 'features',
      label: brief.features.label,
      entry: brief.features,
      generatedValue: brief.features.value,
      isInitiallyConfirmed: brief.features.isConfirmed,
      helperText: 'Confirmed capabilities requested in the client wording.',
    },
    {
      key: 'constraints',
      label: brief.constraints.label,
      entry: brief.constraints,
      generatedValue: brief.constraints.value,
      isInitiallyConfirmed: brief.constraints.isConfirmed,
      helperText: 'Fixed currency budgets, platform choices, counts, and exclusions.',
    },
    {
      key: 'dates',
      label: brief.dates.label,
      entry: brief.dates,
      generatedValue: brief.dates.value,
      isInitiallyConfirmed: brief.dates.isConfirmed,
      helperText: 'Only absolute or bounded deadlines — urgency words stay out.',
    },
    {
      key: 'responsibilities',
      label: brief.responsibilities.label,
      entry: brief.responsibilities,
      generatedValue: brief.responsibilities.value,
      isInitiallyConfirmed: brief.responsibilities.isConfirmed,
      helperText: 'Explicit client vs builder ownership clauses.',
    },
  ];

  const fullBriefMd = exportBriefMarkdown(analysis, briefState);
  const readyToSend = p1Total > 0 && p1AskedCount === p1Total;

  const commitFieldChange = (field: keyof EditableBriefState, nextValue: string) => {
    const prevValue = briefState[field];
    if (prevValue === nextValue) return;
    setHistory((prev) => {
      const entry = prev[field] ?? { past: [], future: [] };
      return {
        ...prev,
        [field]: {
          past: [...entry.past.slice(-24), prevValue],
          future: [],
        },
      };
    });
    onChangeField(field, nextValue);
  };

  const handleUndo = (field: keyof EditableBriefState) => {
    const entry = history[field];
    if (!entry || entry.past.length === 0) return;
    const previous = entry.past[entry.past.length - 1]!;
    const current = briefState[field];
    setHistory((prev) => ({
      ...prev,
      [field]: {
        past: entry.past.slice(0, -1),
        future: [current, ...entry.future.slice(0, 24)],
      },
    }));
    onChangeField(field, previous);
  };

  const handleRedo = (field: keyof EditableBriefState) => {
    const entry = history[field];
    if (!entry || entry.future.length === 0) return;
    const next = entry.future[0]!;
    const current = briefState[field];
    setHistory((prev) => ({
      ...prev,
      [field]: {
        past: [...entry.past.slice(-24), current],
        future: entry.future.slice(1),
      },
    }));
    onChangeField(field, next);
  };

  return (
    <div className="space-y-4">
      {/* User-triggered Ready to Send Stamp */}
      {readyToSend && (
        <div
          role="status"
          aria-label="Ready to send stamp"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-confirmed-border bg-confirmed-bg/85 px-4 py-2.5 text-confirmed-text"
        >
          <div className="flex items-center gap-2">
            <Stamp className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider">
              Ready to send · All P1 questions ({p1AskedCount}/{p1Total}) marked as asked
            </span>
          </div>
          <span className="text-[11px] opacity-90">
            Marked by your question checklist actions
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-desk-ink">
            Confirmed-Only Project Brief
          </p>
          <p className="text-xs text-desk-secondary tabular-nums">
            {brief.settledCount} confirmed · {brief.openItemsCount} open items excluded from facts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showCompare}
            onClick={() => setShowCompare((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-transform duration-75 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              showCompare
                ? 'border-brand bg-brand text-[var(--on-brand)]'
                : 'border-desk-border bg-desk-surface text-desk-ink hover:bg-desk-muted'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            Compare Raw vs Brief
          </button>

          <CopyButton
            text={fullBriefMd}
            label="Copy brief"
            onCopied={onCopied}
            ariaLabel="Copy brief as full markdown"
          />
        </div>
      </div>

      {/* Tier 3: Before / After Interactive Split Slider */}
      {showCompare && (
        <section
          aria-label="Before and after raw request vs brief comparison"
          className="no-print rounded-xl border border-desk-border bg-desk-paper p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-desk-ink">
              Before / After Split ({splitPct}% raw / {100 - splitPct}% brief)
            </span>
            <label className="flex items-center gap-2 text-[11px] text-desk-secondary">
              <span>Split slider:</span>
              <input
                type="range"
                min={25}
                max={75}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
                aria-label="Before and after split position"
                className="w-32 accent-[var(--brand-primary)]"
              />
            </label>
          </div>

          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-[var(--split-left)_minmax(0,1fr)]"
            style={{ ['--split-left' as string]: `${splitPct}%` }}
          >
            <div className="rounded-lg border border-desk-border bg-desk-surface p-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-desk-tertiary">
                Before · Raw client wording
              </p>
              <p className="mt-1.5 font-mono text-xs leading-relaxed text-desk-ink whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                {analysis.input.slice(0, analysis.analyzedLength)}
              </p>
            </div>
            <div className="rounded-lg border border-confirmed-border/70 bg-desk-surface p-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-confirmed-text">
                After · Confirmed-only brief
              </p>
              <dl className="mt-1.5 space-y-1.5 text-xs max-h-48 overflow-y-auto">
                {fields.map((f) => (
                  <div key={`cmp-${f.key}`}>
                    <dt className="font-semibold text-desk-secondary text-[11px]">{f.label}</dt>
                    <dd
                      className={`font-mono text-[11px] ${
                        briefState[f.key] === TO_BE_CONFIRMED
                          ? 'text-missing-text italic'
                          : 'text-desk-ink'
                      }`}
                    >
                      {briefState[f.key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      )}

      <div className="space-y-3">
        {fields.map((field) => {
          const currentValue = briefState[field.key];
          const trimmed = currentValue.trim();
          const isUnresolvedPlaceholder =
            trimmed.length === 0 || trimmed === TO_BE_CONFIRMED;
          const isModified = currentValue !== field.generatedValue;
          const isGap = !field.isInitiallyConfirmed && isUnresolvedPlaceholder;
          const isSolidifiedGap = !field.isInitiallyConfirmed && !isUnresolvedPlaceholder;
          const fieldHist = history[field.key];
          const canUndo = (fieldHist?.past.length ?? 0) > 0;
          const canRedo = (fieldHist?.future.length ?? 0) > 0;

          return (
            <div
              key={field.key}
              className={`rounded-xl border p-4 transition-all duration-200 ${
                isGap
                  ? 'gap-hatch border-dashed border-unclear-border'
                  : isSolidifiedGap
                    ? 'border-brand/70 bg-brand-soft/30'
                    : 'border-desk-border bg-desk-paper'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor={`brief-field-${field.key}`}
                    className="text-xs font-semibold uppercase tracking-wide text-desk-secondary"
                  >
                    {field.label}
                  </label>

                  {isGap ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-missing-border bg-missing-bg px-2 py-0.5 text-[11px] font-medium text-missing-text">
                      <CircleDashed className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      Gap marker · {TO_BE_CONFIRMED}
                    </span>
                  ) : isSolidifiedGap ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-brand/40 bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      Filled by you (verify with client)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg px-2 py-0.5 text-[11px] font-medium text-confirmed-text">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      Confirmed quote
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1 no-print">
                  <button
                    type="button"
                    disabled={!canUndo}
                    onClick={() => handleUndo(field.key)}
                    aria-label={`Undo ${field.label}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 text-[11px] font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Undo2 className="h-3 w-3" aria-hidden="true" />
                    Undo
                  </button>
                  <button
                    type="button"
                    disabled={!canRedo}
                    onClick={() => handleRedo(field.key)}
                    aria-label={`Redo ${field.label}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 text-[11px] font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Redo2 className="h-3 w-3" aria-hidden="true" />
                    Redo
                  </button>
                  {isModified && (
                    <button
                      type="button"
                      onClick={() => {
                        setHistory((prev) => ({
                          ...prev,
                          [field.key]: { past: [], future: [] },
                        }));
                        onResetField(field.key);
                      }}
                      aria-label={`Reset ${field.label} to generated text`}
                      className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 text-[11px] font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                      Reset section
                    </button>
                  )}
                  <CopyButton
                    text={`${field.label}: ${currentValue}`}
                    label="Copy"
                    onCopied={onCopied}
                    ariaLabel={`Copy ${field.label}`}
                  />
                </div>
              </div>

              <textarea
                id={`brief-field-${field.key}`}
                rows={2}
                value={currentValue}
                onChange={(e) => commitFieldChange(field.key, e.target.value)}
                onFocus={() => {
                  if (currentValue === TO_BE_CONFIRMED) {
                    onChangeField(field.key, '');
                  }
                }}
                onBlur={() => {
                  if (!currentValue.trim() && !field.isInitiallyConfirmed) {
                    onChangeField(field.key, TO_BE_CONFIRMED);
                  }
                }}
                aria-describedby={`brief-help-${field.key}`}
                className="mt-2.5 w-full rounded-lg border border-desk-border bg-desk-surface px-3 py-2 text-sm text-desk-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              />

              <p id={`brief-help-${field.key}`} className="mt-1.5 text-[11px] text-desk-tertiary">
                {field.helperText}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
