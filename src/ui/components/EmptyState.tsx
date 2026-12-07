import { lazy, Suspense } from 'react';

interface EmptyStateProps {
  onTryDemoSample?: () => void;
  forceStaticDemo?: boolean;
}

const HeroDemo = lazy(() =>
  import('./HeroDemo').then((m) => ({ default: m.HeroDemo })),
);

function HeroDemoSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="lg:col-span-6 min-h-[224px] rounded-2xl border border-desk-border bg-desk-paper p-4 desk-shadow"
    />
  );
}

export function EmptyState({ onTryDemoSample, forceStaticDemo = false }: EmptyStateProps) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6 space-y-3">
          <p className="inline-flex items-center gap-2 rounded-full border border-desk-border bg-desk-surface px-3 py-1 font-mono text-xs font-medium text-brand">
            Evidence-first scoping
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-desk-ink sm:text-[44px] sm:leading-[1.12]">
            Know what the client actually said.
          </h1>
          <p className="max-w-2xl text-base text-desk-secondary leading-relaxed">
            Paste one messy chat or email request. BriefReady separates confirmed quotes from vague
            wording and unsettled decisions — never inventing a requirement.
          </p>
        </div>

        <Suspense fallback={<HeroDemoSkeleton />}>
          <HeroDemo onTryDemoSample={onTryDemoSample} forceStatic={forceStaticDemo} />
        </Suspense>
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
            <path
              d="M12 13h12M12 18h9M12 23h6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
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
            <path
              d="M12 18.5l4 4 8.5-8.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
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
            <path
              d="M12 13h12v10H16l-4 3v-3z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-desk-ink">3. Edit &amp; ask cleanly</p>
            <p className="mt-0.5 text-xs text-desk-secondary">
              Copy a quote-backed brief, deliverables checklist, and prioritized client questions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
