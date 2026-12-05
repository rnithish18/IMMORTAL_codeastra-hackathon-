import { AlertTriangle, CheckCircle2, CircleDashed } from 'lucide-react';
import type { AnalysisCounts, Finding, Label } from '../../engine/types';

export type LabelFilter = 'all' | Label;

interface ReviewTableProps {
  findings: readonly Finding[];
  counts: AnalysisCounts;
  filter: LabelFilter;
  onChangeFilter: (next: LabelFilter) => void;
  activeFindingId: string | null;
  selectedFindingId: string | null;
  onSelectFinding: (id: string) => void;
  onHoverFinding: (id: string | null) => void;
  registerRowRef: (findingId: string, el: HTMLElement | null) => void;
}

const LABEL_BADGE: Record<
  Label,
  { text: string; classes: string; Icon: typeof CheckCircle2 }
> = {
  confirmed: {
    text: 'Confirmed',
    classes: 'border-confirmed-border bg-confirmed-bg text-confirmed-text',
    Icon: CheckCircle2,
  },
  unclear: {
    text: 'Unclear',
    classes: 'border-unclear-border bg-unclear-bg text-unclear-text',
    Icon: AlertTriangle,
  },
  missing: {
    text: 'Missing',
    classes: 'border-dashed border-missing-border bg-missing-bg text-missing-text',
    Icon: CircleDashed,
  },
};

export function ReviewTable({
  findings,
  counts,
  filter,
  onChangeFilter,
  activeFindingId,
  selectedFindingId,
  onSelectFinding,
  onHoverFinding,
  registerRowRef,
}: ReviewTableProps) {
  const filtered =
    filter === 'all' ? findings : findings.filter((f) => f.label === filter);

  const filterOptions: Array<{ id: LabelFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.total },
    { id: 'confirmed', label: 'Confirmed', count: counts.confirmed },
    { id: 'unclear', label: 'Unclear', count: counts.unclear },
    { id: 'missing', label: 'Missing', count: counts.missing },
  ];

  return (
    <div className="space-y-4">
      {/* Counts & filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter findings by label"
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  active
                    ? 'border-brand bg-brand text-[var(--on-brand)]'
                    : 'border-desk-border bg-desk-paper text-desk-secondary hover:bg-desk-muted hover:text-desk-ink'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                    active ? 'bg-black/15 text-[var(--on-brand)]' : 'bg-desk-muted text-desk-ink'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-mono text-[11px] text-desk-tertiary tabular-nums">
          {counts.confirmed} Confirmed · {counts.unclear} Unclear · {counts.missing} Missing
        </p>
      </div>

      {/* Findings list */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-desk-border bg-desk-paper p-6 text-center text-sm text-desk-secondary">
          No findings match the selected filter.
        </div>
      ) : (
        <ul className="space-y-2" aria-label="Extracted findings">
          {filtered.map((finding) => {
            const badge = LABEL_BADGE[finding.label];
            const Icon = badge.Icon;
            const isSelected = selectedFindingId === finding.id;
            const isHovered = activeFindingId === finding.id;
            const isDimmed =
              activeFindingId !== null && activeFindingId !== finding.id;

            return (
              <li key={finding.id}>
                <button
                  type="button"
                  ref={(el) => registerRowRef(finding.id, el)}
                  data-row-finding-id={finding.id}
                  onClick={() => onSelectFinding(finding.id)}
                  onMouseEnter={() => onHoverFinding(finding.id)}
                  onMouseLeave={() => onHoverFinding(null)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    isSelected || isHovered
                      ? 'border-brand bg-brand-soft/45 ring-1 ring-brand/40'
                      : 'border-desk-border bg-desk-paper hover:border-desk-tertiary/60 hover:bg-desk-surface'
                  } ${isDimmed ? 'opacity-65' : 'opacity-100'}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                      >
                        <Icon className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        {badge.text}
                      </span>

                      <span className="rounded-md bg-desk-muted px-2 py-0.5 font-mono text-[11px] text-desk-secondary">
                        {finding.category}
                      </span>

                      <span className="text-xs font-medium text-desk-tertiary">
                        {finding.topic}
                      </span>
                    </div>

                    {finding.start !== undefined && finding.end !== undefined && (
                      <span className="font-mono text-[11px] text-desk-tertiary tabular-nums">
                        @{finding.start}–{finding.end}
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    {finding.quote ? (
                      <p className="inline-block rounded bg-desk-muted/80 px-2 py-0.5 font-mono text-xs font-medium text-desk-ink break-words">
                        &ldquo;{finding.quote}&rdquo;
                      </p>
                    ) : (
                      <p className="inline-block rounded border border-dashed border-missing-border bg-missing-bg/50 px-2 py-0.5 font-mono text-xs italic text-missing-text">
                        No quote in request — unsettled decision
                      </p>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-desk-secondary leading-relaxed">
                    {finding.reason}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
