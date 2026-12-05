import { AlertTriangle, CheckCircle2, CircleDashed, Info } from 'lucide-react';

export function Legend() {
  return (
    <section
      aria-label="How to read findings"
      className="no-print flex flex-col gap-3 rounded-xl border border-desk-border bg-desk-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-semibold uppercase tracking-wider text-desk-tertiary">
          How to read this
        </span>

        <span className="inline-flex items-center gap-1.5 font-medium text-confirmed-text">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="confirmed-underline">Confirmed</span>
          <span className="text-desk-secondary font-normal">explicit quote</span>
        </span>

        <span className="inline-flex items-center gap-1.5 font-medium text-unclear-text">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="unclear-wavy">Unclear</span>
          <span className="text-desk-secondary font-normal">vague or approx.</span>
        </span>

        <span className="inline-flex items-center gap-1.5 font-medium text-missing-text">
          <CircleDashed className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="border-b border-dashed border-missing-border">Missing</span>
          <span className="text-desk-secondary font-normal">not settled</span>
        </span>
      </div>

      <p className="inline-flex items-center gap-1.5 text-desk-secondary shrink-0">
        <Info className="h-3.5 w-3.5 text-brand shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <span>This is a draft. Review it before sending.</span>
      </p>
    </section>
  );
}
