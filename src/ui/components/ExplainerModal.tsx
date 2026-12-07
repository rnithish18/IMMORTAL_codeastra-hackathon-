import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface ExplainerModalProps {
  open: boolean;
  onClose: () => void;
}

const INVARIANTS = [
  {
    title: 'Exact-offset quote lock',
    detail:
      'Every Confirmed or Unclear finding holds exact start and end indices matching the raw pasted string character-for-character. Quotes are never paraphrased or invented.',
  },
  {
    title: 'Missing items never masquerade as facts',
    detail:
      'Unsettled project decisions (like missing deadlines, page counts, or text ownership) carry no quote and render in dashed "To be confirmed" gap slots.',
  },
  {
    title: 'Confirmed-only brief generation',
    detail:
      'The brief generator reads exclusively from findings labelled Confirmed. Anything Unclear or Missing stays visibly unresolved until you edit it yourself.',
  },
  {
    title: 'No silent conversions',
    detail:
      'Relative phrases like "by Friday", uncurrencied numbers like "15k", and client wording like "a shop" are kept verbatim instead of being converted into assumptions.',
  },
  {
    title: 'Plain-text XSS safety',
    detail:
      'All pasted requests and HTML snippets render strictly as React plain text nodes, never evaluated as HTML.',
  },
  {
    title: '100% offline in your browser',
    detail:
      'No backend, no database, no analytics, and no external font CDN requests. Everything runs locally on your machine.',
  },
];

export function ExplainerModal({ open, onClose }: ExplainerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="explainer-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-desk-border bg-desk-surface p-6 desk-shadow sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              Trust Architecture
            </span>
            <h2 id="explainer-title" className="mt-3 font-display text-2xl font-semibold text-desk-ink">
              How BriefReady avoids guessing
            </h2>
            <p className="mt-1 text-sm text-desk-secondary">
              Six non-negotiable guarantees enforced in code and automated tests.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-desk-border p-1.5 text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-6 space-y-3">
          {INVARIANTS.map((item, idx) => (
            <li
              key={item.title}
              className="rounded-xl border border-desk-border bg-desk-paper p-4"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-brand tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="text-sm font-semibold text-desk-ink">{item.title}</h3>
              </div>
              <p className="mt-1.5 pl-6 text-sm text-desk-secondary leading-relaxed">
                {item.detail}
              </p>
            </li>
          ))}
        </ol>

        <p className="mt-4 rounded-xl border border-desk-border bg-desk-muted/50 px-3.5 py-2.5 text-xs text-desk-secondary leading-relaxed">
          <strong className="font-semibold text-desk-ink">Honest limits:</strong> BriefReady is
          deterministic and rule-based — it does not guess implied requirements or detect
          contradictions across separate messages, so you stay in control to confirm, demote,
          dismiss, or teach it.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
