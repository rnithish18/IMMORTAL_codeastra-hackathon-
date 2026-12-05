import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed } from 'lucide-react';

const DEMO_STEPS = [
  {
    step: 0,
    caption: 'Client message pasted',
    confirmedActive: false,
    unclearActive: false,
    missingActive: false,
  },
  {
    step: 1,
    caption: 'Explicit deliverable locked with exact quote',
    confirmedActive: true,
    unclearActive: false,
    missingActive: false,
  },
  {
    step: 2,
    caption: 'Vague & urgent words flagged for follow-up',
    confirmedActive: true,
    unclearActive: true,
    missingActive: false,
  },
  {
    step: 3,
    caption: 'Missing decisions surfaced as dashed gaps',
    confirmedActive: true,
    unclearActive: true,
    missingActive: true,
  },
];

export function EmptyState() {
  const [stepIdx, setStepIdx] = useState(3);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStepIdx(3);
      return;
    }

    setStepIdx(0);
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % DEMO_STEPS.length);
    }, 1700);
    return () => window.clearInterval(id);
  }, []);

  const state = DEMO_STEPS[stepIdx] ?? DEMO_STEPS[3]!;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="inline-flex items-center gap-2 rounded-full border border-desk-border bg-desk-surface px-3 py-1 font-mono text-xs font-medium text-brand">
            Evidence-first scoping
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-desk-ink sm:text-[44px] sm:leading-[1.12]">
            Know what the client actually said.
          </h1>
          <p className="max-w-2xl text-base text-desk-secondary leading-relaxed">
            Paste one messy chat or email request. BriefReady separates confirmed quotes from vague wording and unsettled decisions — never inventing a requirement.
          </p>
        </div>

        {/* Live animated micro-demo card with inline document schematic */}
        <aside
          aria-label="Example evidence extraction preview"
          className="lg:col-span-5 rounded-2xl border border-desk-border bg-desk-paper p-4 desk-shadow"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-desk-tertiary">
            <span>LIVE TRACE PREVIEW</span>
            <span>{state.caption}</span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            {/* Inline document schematic SVG (no stock art) */}
            <svg
              viewBox="0 0 64 76"
              className="h-[76px] w-16 shrink-0 hidden sm:block"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="60"
                height="72"
                rx="8"
                fill="var(--bg-surface)"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />
              <rect
                x="10"
                y="12"
                width="44"
                height="8"
                rx="3"
                fill={state.confirmedActive ? 'var(--confirmed-bg)' : 'var(--bg-muted)'}
                stroke={state.confirmedActive ? 'var(--confirmed-border)' : 'transparent'}
                strokeWidth="1"
              />
              <path
                d="M10 30h26"
                stroke={state.unclearActive ? 'var(--unclear-border)' : 'var(--border-hairline)'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="3 3"
              />
              <rect
                x="10"
                y="40"
                width="44"
                height="10"
                rx="3"
                fill={state.missingActive ? 'var(--missing-bg)' : 'var(--bg-muted)'}
                stroke={state.missingActive ? 'var(--missing-border)' : 'var(--border-hairline)'}
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <path d="M10 60h32" stroke="var(--border-hairline)" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm leading-relaxed text-desk-ink">
                <span
                  className={
                    state.confirmedActive
                      ? 'rounded px-1 py-0.5 bg-confirmed-bg text-confirmed-text confirmed-underline transition-colors duration-200'
                      : 'transition-colors duration-200'
                  }
                >
                  Build a{' '}
                  <span
                    className={
                      state.unclearActive
                        ? 'rounded px-1 bg-unclear-bg text-unclear-text unclear-wavy transition-colors duration-200'
                        : 'transition-colors duration-200'
                    }
                  >
                    modern
                  </span>{' '}
                  website
                </span>{' '}
                <span
                  className={
                    state.unclearActive
                      ? 'rounded px-1 py-0.5 bg-unclear-bg text-unclear-text unclear-wavy transition-colors duration-200'
                      : 'transition-colors duration-200'
                  }
                >
                  quickly
                </span>
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium transition-opacity duration-200 ${
                    state.confirmedActive
                      ? 'border-confirmed-border bg-confirmed-bg text-confirmed-text opacity-100'
                      : 'border-desk-border bg-desk-muted text-desk-tertiary opacity-40'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  Confirmed: website
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium transition-opacity duration-200 ${
                    state.unclearActive
                      ? 'border-unclear-border bg-unclear-bg text-unclear-text opacity-100'
                      : 'border-desk-border bg-desk-muted text-desk-tertiary opacity-40'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  Unclear: modern, quickly
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 font-medium transition-opacity duration-200 ${
                    state.missingActive
                      ? 'border-missing-border bg-missing-bg text-missing-text opacity-100'
                      : 'border-desk-border bg-desk-muted text-desk-tertiary opacity-40'
                  }`}
                >
                  <CircleDashed className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  Missing: budget, deadline
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* 3-step How it works strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-xl border border-desk-border bg-desk-surface p-4">
          <svg
            viewBox="0 0 36 36"
            className="h-9 w-9 shrink-0 text-brand"
            fill="none"
            aria-hidden="true"
          >
            <rect x="4" y="4" width="28" height="28" rx="8" fill="currentColor" fillOpacity="0.1" />
            <path d="M12 13h12M12 18h9M12 23h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-desk-ink">1. Paste client message</p>
            <p className="mt-0.5 text-xs text-desk-secondary">
              WhatsApp chats, bullet lists, or long emails — up to 5,000 characters.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-desk-border bg-desk-surface p-4">
          <svg
            viewBox="0 0 36 36"
            className="h-9 w-9 shrink-0 text-confirmed-text"
            fill="none"
            aria-hidden="true"
          >
            <rect x="4" y="4" width="28" height="28" rx="8" fill="currentColor" fillOpacity="0.12" />
            <path d="M12 18.5l4 4 8.5-8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-desk-ink">2. Separate fact from fog</p>
            <p className="mt-0.5 text-xs text-desk-secondary">
              Confirmed quotes lock to exact offsets; vague terms and gaps are surfaced visibly.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-desk-border bg-desk-surface p-4">
          <svg
            viewBox="0 0 36 36"
            className="h-9 w-9 shrink-0 text-unclear-text"
            fill="none"
            aria-hidden="true"
          >
            <rect x="4" y="4" width="28" height="28" rx="8" fill="currentColor" fillOpacity="0.12" />
            <path d="M12 13h12v10H16l-4 3v-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-desk-ink">3. Edit & ask cleanly</p>
            <p className="mt-0.5 text-xs text-desk-secondary">
              Copy a quote-backed brief, deliverables checklist, and prioritized client questions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
