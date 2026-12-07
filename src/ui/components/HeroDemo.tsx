import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  FastForward,
} from 'lucide-react';

interface HeroDemoProps {
  onTryDemoSample?: () => void;
  forceStatic?: boolean;
}

const DEMO_PHASES = [
  {
    phase: 0,
    caption: '1 · Client request typed',
    typedText: 'Build a modern website quickly...',
    highlighted: false,
    columnsVisible: false,
    briefFilled: false,
  },
  {
    phase: 1,
    caption: '2 · Exact phrases highlighted',
    typedText: 'Build a modern website quickly for my bakery. Budget around 15k.',
    highlighted: true,
    columnsVisible: false,
    briefFilled: false,
  },
  {
    phase: 2,
    caption: '3 · Sorted into facts, fog & gaps',
    typedText: 'Build a modern website quickly for my bakery. Budget around 15k.',
    highlighted: true,
    columnsVisible: true,
    briefFilled: false,
  },
  {
    phase: 3,
    caption: '4 · Brief & gap slot filled safely',
    typedText: 'Build a modern website quickly for my bakery. Budget around 15k.',
    highlighted: true,
    columnsVisible: true,
    briefFilled: true,
  },
] as const;

export function HeroDemo({ onTryDemoSample, forceStatic = false }: HeroDemoProps) {
  const [phaseIdx, setPhaseIdx] = useState(3);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const hasMatchMedia =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function';
    const prefersReduced =
      hasMatchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasMatchMedia || prefersReduced || skipped || forceStatic) {
      setPhaseIdx(3);
      return;
    }

    let intervalId: number | null = null;
    const startDelay = window.setTimeout(() => {
      setPhaseIdx(0);
      intervalId = window.setInterval(() => {
        setPhaseIdx((prev) => (prev + 1) % DEMO_PHASES.length);
      }, 2100);
    }, 7500);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [skipped, forceStatic]);

  const current = DEMO_PHASES[phaseIdx] ?? DEMO_PHASES[3]!;

  return (
    <aside
      aria-label="Interactive workflow preview"
      className="lg:col-span-6 rounded-2xl border border-desk-border bg-desk-paper p-4 desk-shadow"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-desk-tertiary">
        <span className="shrink-0">LIVE WORKFLOW PREVIEW</span>
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate">{current.caption}</span>
          <button
            type="button"
            onClick={() => {
              setSkipped(true);
              setPhaseIdx(3);
            }}
            aria-label="Skip demo animation"
            className="inline-flex shrink-0 items-center gap-1 rounded border border-desk-border bg-desk-surface px-1.5 py-0.5 text-[10px] font-medium text-desk-secondary hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <FastForward className="h-2.5 w-2.5" aria-hidden="true" />
            Skip
          </button>
        </div>
      </div>

      <div className="mt-3 min-h-[184px] flex flex-col justify-between gap-2.5">
        <div className="rounded-xl border border-desk-border/80 bg-desk-surface px-3 py-2 font-mono text-xs leading-relaxed text-desk-ink h-[64px] sm:h-[52px] flex items-center overflow-hidden">
          {!current.highlighted ? (
            <span>
              {current.typedText}
              <span
                className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-brand opacity-70"
                aria-hidden="true"
              />
            </span>
          ) : (
            <span>
              <span className="rounded px-1 py-0.5 bg-confirmed-bg text-confirmed-text confirmed-underline">
                Build a{' '}
                <span className="rounded px-0.5 bg-unclear-bg text-unclear-text unclear-wavy">
                  modern
                </span>{' '}
                website
              </span>{' '}
              <span className="rounded px-1 py-0.5 bg-unclear-bg text-unclear-text unclear-wavy">
                quickly
              </span>{' '}
              for my bakery. Budget{' '}
              <span className="rounded px-1 py-0.5 bg-unclear-bg text-unclear-text unclear-wavy">
                around 15k
              </span>
              .
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div
            className={`rounded-lg border px-2 py-1.5 ${
              current.columnsVisible
                ? 'border-confirmed-border/70 bg-confirmed-bg/50'
                : 'border-desk-border bg-desk-muted'
            }`}
          >
            <p
              className={`flex items-center gap-1 text-[10px] font-semibold ${
                current.columnsVisible ? 'text-confirmed-text' : 'text-desk-secondary'
              }`}
            >
              <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Confirmed
            </p>
            <p
              className={`mt-0.5 font-mono text-[11px] truncate ${
                current.columnsVisible ? 'text-desk-ink' : 'text-desk-secondary'
              }`}
            >
              website
            </p>
          </div>
          <div
            className={`rounded-lg border px-2 py-1.5 ${
              current.columnsVisible
                ? 'border-unclear-border/70 bg-unclear-bg/50'
                : 'border-desk-border bg-desk-muted'
            }`}
          >
            <p
              className={`flex items-center gap-1 text-[10px] font-semibold ${
                current.columnsVisible ? 'text-unclear-text' : 'text-desk-secondary'
              }`}
            >
              <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Unclear
            </p>
            <p
              className={`mt-0.5 font-mono text-[11px] truncate ${
                current.columnsVisible ? 'text-desk-ink' : 'text-desk-secondary'
              }`}
            >
              modern, quickly
            </p>
          </div>
          <div
            className={`rounded-lg border border-dashed px-2 py-1.5 ${
              current.columnsVisible
                ? 'border-missing-border bg-missing-bg/50'
                : 'border-desk-border bg-desk-muted'
            }`}
          >
            <p
              className={`flex items-center gap-1 text-[10px] font-semibold ${
                current.columnsVisible ? 'text-missing-text' : 'text-desk-secondary'
              }`}
            >
              <CircleDashed className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Missing
            </p>
            <p
              className={`mt-0.5 font-mono text-[11px] truncate ${
                current.columnsVisible ? 'text-desk-ink' : 'text-desk-secondary'
              }`}
            >
              deadline, budget
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-desk-border bg-desk-surface px-3 py-1.5">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="text-desk-secondary font-medium shrink-0">Deadline:</span>
            {current.briefFilled ? (
              <span className="rounded border border-confirmed-border bg-confirmed-bg px-2 py-0.5 font-mono text-[11px] font-medium text-confirmed-text">
                Before 20 Dec (confirmed)
              </span>
            ) : (
              <span className="rounded border border-dashed border-missing-border bg-missing-bg px-2 py-0.5 font-mono text-[11px] font-medium text-missing-text">
                To be confirmed
              </span>
            )}
          </div>

          {onTryDemoSample && (
            <button
              type="button"
              onClick={onTryDemoSample}
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Try it yourself
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
