import { CheckCircle2, CircleDashed, RotateCcw } from 'lucide-react';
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
}

interface FieldConfig {
  key: keyof EditableBriefState;
  label: string;
  entry?: BriefEntry;
  generatedValue: string;
  isInitiallyConfirmed: boolean;
  helperText: string;
}

export function BriefEditor({
  analysis,
  briefState,
  onChangeField,
  onResetField,
  onCopied,
}: BriefEditorProps) {
  const { brief } = analysis;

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-desk-ink">
            Confirmed-Only Project Brief
          </p>
          <p className="text-xs text-desk-secondary tabular-nums">
            {brief.settledCount} confirmed · {brief.openItemsCount} open items excluded from facts
          </p>
        </div>

        <CopyButton
          text={fullBriefMd}
          label="Copy brief"
          onCopied={onCopied}
          ariaLabel="Copy brief as full markdown"
        />
      </div>

      <div className="space-y-3">
        {fields.map((field) => {
          const currentValue = briefState[field.key];
          const trimmed = currentValue.trim();
          const isUnresolvedPlaceholder =
            trimmed.length === 0 || trimmed === TO_BE_CONFIRMED;
          const isModified = currentValue !== field.generatedValue;
          const isGap = !field.isInitiallyConfirmed && isUnresolvedPlaceholder;
          const isSolidifiedGap = !field.isInitiallyConfirmed && !isUnresolvedPlaceholder;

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

                <div className="flex items-center gap-1.5 no-print">
                  {isModified && (
                    <button
                      type="button"
                      onClick={() => onResetField(field.key)}
                      aria-label={`Reset ${field.label} to generated text`}
                      className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 text-[11px] font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                      Reset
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
                rows={field.key === 'summary' ? 2 : 2}
                value={currentValue}
                onChange={(e) => onChangeField(field.key, e.target.value)}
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
                placeholder="Type confirmed answer or leave as To be confirmed"
                className="mt-2.5 w-full rounded-lg border border-desk-border bg-desk-surface/90 px-3 py-2 text-sm text-desk-ink placeholder:text-desk-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              />

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-desk-tertiary">
                <span>{field.helperText}</span>
                {field.entry && field.entry.quotes.length > 0 && (
                  <span className="font-mono">
                    Source quotes: {field.entry.quotes.map((q) => `"${q}"`).join(', ')}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
