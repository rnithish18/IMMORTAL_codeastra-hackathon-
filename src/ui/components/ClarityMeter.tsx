import type { AnalysisCounts } from '../../engine/types';

interface ClarityMeterProps {
  counts: AnalysisCounts;
}

export function ClarityMeter({ counts }: ClarityMeterProps) {
  const settled = counts.confirmed;
  const total = counts.confirmed + counts.unclear + counts.missing;
  const ratio = total > 0 ? settled / total : 0;

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      aria-label={`${settled} of ${total} points settled`}
      className="inline-flex items-center gap-3 rounded-xl border border-desk-border bg-desk-surface px-3.5 py-2 desk-shadow"
    >
      <div className="relative h-10 w-10 shrink-0" aria-hidden="true">
        <svg viewBox="0 0 40 40" className="h-10 w-10 -rotate-90">
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="var(--bg-muted)"
            strokeWidth="4"
          />
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="var(--confirmed-text)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold text-desk-ink tabular-nums">
          {settled}/{total}
        </span>
      </div>

      <div className="min-w-0">
        <p className="text-xs font-semibold text-desk-ink tabular-nums">
          {settled} of {total} points settled
        </p>
        <p className="font-mono text-[11px] text-desk-tertiary tabular-nums">
          {counts.confirmed} confirmed · {counts.unclear} unclear · {counts.missing} missing
        </p>
      </div>
    </div>
  );
}
