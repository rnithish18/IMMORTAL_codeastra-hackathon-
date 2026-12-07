import { X } from 'lucide-react';
import { explainFinding } from '../../engine/explain';
import type { Finding } from '../../engine/types';

interface WhyThisPanelProps {
  finding: Finding;
  onClose: () => void;
}

/**
 * Plain-text, keyboard-accessible explanation panel showing exact rule-engine
 * metadata, matched pattern/lexicon entry, quote offsets, and confirmation criteria.
 */
export function WhyThisPanel({ finding, onClose }: WhyThisPanelProps) {
  const info = explainFinding(finding);

  return (
    <div
      role="region"
      aria-label={`Explanation for ${finding.topic}`}
      className="mt-2 rounded-xl border border-brand/40 bg-desk-surface p-3 text-xs text-desk-ink space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-brand">
          Why this? · {info.detectorName}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close explanation"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-desk-border bg-desk-paper text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-desk-tertiary">
            Rule ID
          </dt>
          <dd className="font-mono text-[11px] text-desk-ink">{info.ruleId}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-desk-tertiary">
            Matched by
          </dt>
          <dd className="font-mono text-[11px] text-desk-ink break-words">{info.matchedBy}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-desk-tertiary">
            Label produced
          </dt>
          <dd className="font-mono text-[11px] text-desk-ink capitalize">{info.label}</dd>
        </div>
        {info.quote !== null && (
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-desk-tertiary">
              Exact quote {info.offsets ? `(${info.offsets})` : ''}
            </dt>
            <dd className="font-mono text-[11px] text-desk-ink break-words">
              &ldquo;{info.quote}&rdquo;
            </dd>
          </div>
        )}
      </dl>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-desk-tertiary">
          Reason
        </p>
        <p className="text-xs text-desk-secondary leading-relaxed">{info.reason}</p>
      </div>

      {info.whatWouldConfirm && (
        <div className="rounded-lg border border-confirmed-border/60 bg-confirmed-bg/40 px-2.5 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-confirmed-text">
            What would make this Confirmed
          </p>
          <p className="mt-0.5 text-xs text-desk-ink">{info.whatWouldConfirm}</p>
        </div>
      )}

      {info.searchedCues.length > 0 && (
        <div className="rounded-lg border border-dashed border-missing-border bg-missing-bg/40 px-2.5 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-missing-text">
            Evidence cues searched for and not found
          </p>
          <ul className="mt-1 list-disc pl-4 space-y-0.5 text-xs text-desk-secondary">
            {info.searchedCues.map((cue) => (
              <li key={cue}>{cue}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
