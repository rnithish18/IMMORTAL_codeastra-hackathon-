import { ArrowRight, Eraser, Sparkles } from 'lucide-react';
import { MAX_INPUT_CHARS } from '../../engine/normalize';
import { SAMPLE_REQUESTS } from '../../engine/samples';
import { PrivacyNote } from './PrivacyNote';

interface InputPanelProps {
  value: string;
  onChange: (next: string) => void;
  onReview: (textOverride?: string) => void;
  onSelectSample: (sampleText: string, sampleTitle: string) => void;
  onClear: () => void;
  validationError: string | null;
}

export function InputPanel({
  value,
  onChange,
  onReview,
  onSelectSample,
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
      className="rounded-2xl border border-desk-border bg-desk-surface p-5 desk-shadow sm:p-6"
    >
      {/* Sample chips */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-desk-secondary mr-1">
            <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.5} aria-hidden="true" />
            Try a sample:
          </span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample.text, sample.title)}
              className="rounded-full border border-desk-border bg-desk-paper px-2.5 py-1 text-xs font-medium text-desk-ink hover:border-brand hover:bg-brand-soft hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand transition-colors"
            >
              {sample.chipLabel}
            </button>
          ))}
        </div>

        <label className="sr-only" htmlFor="sample-select-menu">
          Choose a sample client request
        </label>
        <select
          id="sample-select-menu"
          defaultValue=""
          onChange={(e) => {
            const match = SAMPLE_REQUESTS.find((s) => s.id === e.target.value);
            if (match) {
              onSelectSample(match.text, match.title);
              e.target.value = '';
            }
          }}
          className="rounded-lg border border-desk-border bg-desk-paper px-2.5 py-1.5 text-xs font-medium text-desk-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:hidden"
        >
          <option value="" disabled>
            Select sample…
          </option>
          {SAMPLE_REQUESTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.channel})
            </option>
          ))}
        </select>
      </div>

      {/* Textarea */}
      <div className="mt-4">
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
          rows={7}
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

      {/* Footer action bar */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

          <button
            type="button"
            onClick={() => onReview()}
            className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-[var(--on-brand)] shadow-sm hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-desk-surface"
          >
            <span>Review request</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
