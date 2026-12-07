import { Sparkles } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../../engine/samples';

interface SampleGalleryProps {
  onSelectSample: (sampleText: string, sampleTitle: string) => void;
}

export function SampleGallery({ onSelectSample }: SampleGalleryProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.5} aria-hidden="true" />
          <span className="text-xs font-semibold text-desk-ink">
            Sample gallery (8 realistic requests)
          </span>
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
          className="w-full max-w-full rounded-lg border border-desk-border bg-desk-paper px-2.5 py-1.5 text-xs font-medium text-desk-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:hidden"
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

      <div
        role="region"
        aria-label="Sample client requests gallery"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample.text, sample.title)}
            className="group flex flex-col justify-between gap-1.5 rounded-xl border border-desk-border bg-desk-paper p-2.5 text-left hover:border-brand hover:bg-brand-soft/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-desk-ink group-hover:text-brand">
                  {sample.chipLabel}
                </span>
                <span className="shrink-0 rounded-full border border-desk-border bg-desk-surface px-1.5 py-0.5 font-mono text-[10px] text-desk-tertiary">
                  {sample.channel}
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-desk-secondary">
                {sample.text}
              </p>
            </div>
            <p className="border-t border-dashed border-desk-border/80 pt-1.5 text-[11px] leading-snug text-desk-tertiary">
              <span className="font-semibold text-desk-secondary">Notice:</span>{' '}
              {sample.whatToNotice}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
