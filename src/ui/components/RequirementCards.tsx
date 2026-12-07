import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Info,
  Lightbulb,
  MapPin,
  Plus,
} from 'lucide-react';
import type { Category, Finding, RequirementCard } from '../../engine/types';
import { WhyThisPanel } from './WhyThisPopover';

export type ApprovalStatus = 'pending' | 'approved' | 'needs-change';

export interface RequirementTracking {
  approval: ApprovalStatus;
  note: string;
}

interface RequirementCardsProps {
  cards: readonly RequirementCard[];
  findings: readonly Finding[];
  tracking: ReadonlyMap<string, RequirementTracking>;
  addedSuggestedTexts: ReadonlySet<string>;
  onChangeTracking: (cardId: string, next: RequirementTracking) => void;
  onAddSuggestedQuestion: (decisionText: string, sourceCard: RequirementCard) => void;
  onJumpToFinding: (findingId: string) => void;
}

const CONFIRMED_GROUPS: Array<{ category: Category; label: string }> = [
  { category: 'deliverable', label: 'Deliverables' },
  { category: 'feature', label: 'Features' },
  { category: 'constraint', label: 'Constraints & Scope' },
  { category: 'date', label: 'Dates & Deadlines' },
  { category: 'responsibility', label: 'Responsibilities' },
];

export function RequirementCards({
  cards,
  findings,
  tracking,
  addedSuggestedTexts,
  onChangeTracking,
  onAddSuggestedQuestion,
  onJumpToFinding,
}: RequirementCardsProps) {
  const [explainedCardId, setExplainedCardId] = useState<string | null>(null);
  const findingById = useMemo(
    () => new Map(findings.map((f) => [f.id, f])),
    [findings],
  );
  const confirmedCards = cards.filter((c) => c.label === 'confirmed');
  const unclearCards = cards.filter((c) => c.label === 'unclear');
  const missingCards = cards.filter((c) => c.label === 'missing');

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <p className="text-xs font-semibold text-desk-ink">
          Requirement DNA Cards
        </p>
        <p className="text-xs text-desk-secondary">
          One card per extracted item. Confirmed cards link back to exact client offsets; approval statuses and notes below are manual tracking fields you control.
        </p>
      </div>

      {/* Confirmed grouped cards */}
      {confirmedCards.length === 0 ? (
        <div className="gap-hatch rounded-xl border border-dashed border-unclear-border p-5 text-sm text-desk-secondary">
          No explicit requirements confirmed yet. Unclear and missing items appear below.
        </div>
      ) : (
        <div className="space-y-5">
          {CONFIRMED_GROUPS.map((group) => {
            const items = confirmedCards.filter((c) => c.category === group.category);
            if (items.length === 0) return null;

            return (
              <div key={group.category} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-confirmed-text">
                  {group.label} ({items.length})
                </h3>

                <ul className="space-y-3" aria-label={`${group.label} requirement cards`}>
                  {items.map((card) => {
                    const state = tracking.get(card.id) ?? {
                      approval: 'pending',
                      note: '',
                    };

                    return (
                      <li
                        key={card.id}
                        className="rounded-xl border border-desk-border bg-desk-paper p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">
                              {card.reqCode}
                            </span>
                            <span className="text-sm font-semibold text-desk-ink">
                              {card.title}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg px-2 py-0.5 text-[11px] font-medium text-confirmed-text">
                              <CheckCircle2 className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                              Confirmed
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {card.start !== undefined && card.end !== undefined && (
                              <button
                                type="button"
                                onClick={() => onJumpToFinding(card.findingId)}
                                className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2 py-1 font-mono text-[11px] text-desk-secondary hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand tabular-nums"
                              >
                                <MapPin className="h-3 w-3" aria-hidden="true" />
                                @{card.start}–{card.end}
                              </button>
                            )}
                            {findingById.has(card.findingId) && (
                              <button
                                type="button"
                                aria-label={`Why this card: ${card.reqCode}`}
                                aria-expanded={explainedCardId === card.id}
                                title="Why this?"
                                onClick={() =>
                                  setExplainedCardId(explainedCardId === card.id ? null : card.id)
                                }
                                className={`no-print inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                                  explainedCardId === card.id
                                    ? 'border-brand bg-brand-soft text-brand'
                                    : 'border-desk-border bg-desk-surface text-desk-secondary hover:bg-desk-muted hover:text-desk-ink'
                                }`}
                              >
                                <Info className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        {explainedCardId === card.id && findingById.get(card.findingId) && (
                          <WhyThisPanel
                            finding={findingById.get(card.findingId)!}
                            onClose={() => setExplainedCardId(null)}
                          />
                        )}

                        {card.quote && (
                          <button
                            type="button"
                            onClick={() => onJumpToFinding(card.findingId)}
                            className="block w-full rounded-lg border border-confirmed-border/50 bg-confirmed-bg/40 px-3 py-2 text-left font-mono text-xs text-desk-ink hover:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            &ldquo;{card.quote}&rdquo;
                          </button>
                        )}

                        {/* Manual user-controlled approval & note */}
                        <div className="no-print grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center pt-1">
                          <div className="sm:col-span-6">
                            <p className="text-[11px] font-medium text-desk-tertiary mb-1">
                              Client approval (manual tracking):
                            </p>
                            <div
                              role="group"
                              aria-label={`Approval status for ${card.reqCode}`}
                              className="inline-flex rounded-lg border border-desk-border bg-desk-surface p-0.5"
                            >
                              {(
                                [
                                  { id: 'pending', label: 'Pending' },
                                  { id: 'approved', label: 'Approved' },
                                  { id: 'needs-change', label: 'Needs change' },
                                ] as const
                              ).map((opt) => {
                                const active = state.approval === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      onChangeTracking(card.id, {
                                        ...state,
                                        approval: opt.id,
                                      })
                                    }
                                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                                      active
                                        ? 'bg-brand text-[var(--on-brand)]'
                                        : 'text-desk-secondary hover:text-desk-ink'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="sm:col-span-6">
                            <label
                              htmlFor={`req-note-${card.id}`}
                              className="block text-[11px] font-medium text-desk-tertiary mb-1"
                            >
                              Internal note (manual):
                            </label>
                            <input
                              id={`req-note-${card.id}`}
                              type="text"
                              value={state.note}
                              onChange={(e) =>
                                onChangeTracking(card.id, {
                                  ...state,
                                  note: e.target.value,
                                })
                              }
                              placeholder="Add review note..."
                              className="w-full rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs text-desk-ink placeholder:text-desk-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                            />
                          </div>
                        </div>

                        {/* Suggested common decisions */}
                        {card.suggestedDecisions.length > 0 && (
                          <div className="no-print rounded-lg border border-desk-border bg-desk-surface/80 p-3">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-desk-secondary">
                              <Lightbulb
                                className="h-3.5 w-3.5 text-unclear-text"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              Common decisions for this kind of feature. Not stated by the client.
                            </p>

                            <ul className="mt-2 space-y-1.5">
                              {card.suggestedDecisions.map((dec) => {
                                const alreadyAdded = addedSuggestedTexts.has(dec);
                                return (
                                  <li
                                    key={dec}
                                    className="flex flex-wrap items-center justify-between gap-2 text-xs text-desk-secondary"
                                  >
                                    <span>{dec}</span>
                                    <button
                                      type="button"
                                      disabled={alreadyAdded}
                                      onClick={() => onAddSuggestedQuestion(dec, card)}
                                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                                        alreadyAdded
                                          ? 'border-confirmed-border bg-confirmed-bg text-confirmed-text'
                                          : 'border-desk-border bg-desk-paper text-desk-ink hover:border-brand hover:text-brand'
                                      }`}
                                    >
                                      <Plus className="h-3 w-3" aria-hidden="true" />
                                      {alreadyAdded ? 'Added to Questions' : 'Add to questions'}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Unclear cards */}
      {unclearCards.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-desk-border">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-unclear-text">
            Unclear items needing clarification ({unclearCards.length})
          </h3>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {unclearCards.map((card) => (
              <li
                key={card.id}
                className="rounded-xl border border-unclear-border bg-unclear-bg/40 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-unclear-text">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    {card.reqCode}
                  </span>
                  {card.start !== undefined && card.end !== undefined && (
                    <button
                      type="button"
                      onClick={() => onJumpToFinding(card.findingId)}
                      className="font-mono text-[11px] text-desk-secondary hover:text-brand underline"
                    >
                      @{card.start}–{card.end}
                    </button>
                  )}
                </div>
                {card.quote && (
                  <p className="font-mono text-xs font-medium text-desk-ink">
                    &ldquo;{card.quote}&rdquo;
                  </p>
                )}
                <p className="text-xs text-desk-secondary">{card.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Missing gap cards */}
      {missingCards.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-desk-border">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-missing-text">
            Missing decisions — open gaps ({missingCards.length})
          </h3>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {missingCards.map((card) => (
              <li
                key={card.id}
                className="gap-hatch rounded-xl border border-dashed border-missing-border p-3.5 space-y-1"
              >
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-missing-text">
                  <CircleDashed className="h-3 w-3" aria-hidden="true" />
                  {card.reqCode} · {card.topic}
                </div>
                <p className="text-xs text-desk-secondary">{card.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
