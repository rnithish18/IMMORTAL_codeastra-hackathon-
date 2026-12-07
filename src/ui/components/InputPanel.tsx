import { lazy, Suspense } from 'react';
import { ArrowRight, Eraser, Sparkles } from 'lucide-react';
import { MAX_INPUT_CHARS } from '../../engine/normalize';
import { PrivacyNote } from './PrivacyNote';

const SampleGallery = lazy(() =>
  import('./SampleGallery').then((m) => ({ default: m.SampleGallery })),
);

function GallerySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="min-h-[210px] rounded-xl border border-desk-border bg-desk-paper/50 p-4"
    />
  );
}

interface InputPanelProps {
  value: string;
  onChange: (next: string) => void;
  onReview: (textOverride?: string) => void;
  onSelectSample: (sampleText: string, sampleTitle: string) => void;
  onTryGoldenExample?: () => void;
  onClear: () => void;
  validationError: string | null;
}

export function InputPanel({
  value,
  onChange,
  onReview,
  onSelectSample,
  onTryGoldenExample,
  onClear,
  validationError,
}: InputPanelProps) {
  const charCount = value.length;
  const isTooLong = charCount > MAX_INPUT_CHARS;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onReview();
    }
  };

  return (
    <section
      aria-label="Client request input"
      className="rounded-2xl border border-desk-border bg-desk-surface p-5 desk-shadow sm:p-6 space-y-4"
    >
      {/* Textarea first above the fold on mobile, lazy Sample Gallery below */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="client-request-input"
            className="text-sm font-semibold text-desk-ink"
          >
            Paste client chat, email, or brief notes
          </label>
          <span
            className={`font-mono text-xs tabular-nums ${
              isTooLong ? 'font-semibold text-unclear-text' : 'text-desk-tertiary'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
          </span>
        </div>

        <textarea
          id="client-request-input"
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='e.g. "Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k."'
          aria-describedby="input-help-text"
          className="mt-2 w-full rounded-xl border border-desk-border bg-desk-paper p-4 font-mono text-sm leading-relaxed text-desk-ink placeholder:text-desk-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
        />

        <div id="input-help-text" className="mt-2 space-y-1.5">
          {validationError && (
            <p role="alert" className="text-xs font-medium text-missing-text">
              {validationError}
            </p>
          )}
          {isTooLong && (
            <p role="status" className="text-xs font-medium text-unclear-text">
              Requests longer than {MAX_INPUT_CHARS.toLocaleString()} characters are capped at the first{' '}
              {MAX_INPUT_CHARS.toLocaleString()} characters so analysis stays instant and offset-exact.
            </p>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNote />

        <div className="flex flex-wrap items-center gap-2.5">
          {value.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-desk-border bg-desk-surface px-3.5 py-2.5 text-sm font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Eraser className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Clear
            </button>
          )}

          {onTryGoldenExample && (
            <button
              type="button"
              onClick={onTryGoldenExample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft px-3.5 py-2.5 text-sm font-medium text-brand hover:bg-brand-soft/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Try the golden example
            </button>
          )}

          <button
            type="button"
            onClick={() => onReview()}
            className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-[var(--on-brand)] shadow-sm transition-transform duration-75 active:scale-[0.985] motion-reduce:transform-none hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-desk-surface"
          >
            <span>Review request</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Below-the-fold lazy Sample Gallery */}
      <div className="border-t border-desk-border pt-4">
        <Suspense fallback={<GallerySkeleton />}>
          <SampleGallery onSelectSample={onSelectSample} />
        </Suspense>
      </div>
    </section>
  );
}
