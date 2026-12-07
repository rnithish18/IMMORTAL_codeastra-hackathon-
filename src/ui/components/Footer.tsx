import { PrivacyNote } from './PrivacyNote';

export const FEEDBACK_FORM_URL = '';

interface FooterProps {
  onOpenExplainer: () => void;
}

export function Footer({ onOpenExplainer }: FooterProps) {
  const feedbackUrl = FEEDBACK_FORM_URL.trim();
  return (
    <footer className="no-print mt-12 border-t border-desk-border bg-desk-surface/60">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-5 text-xs text-desk-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-desk-ink">Built for CodeAstra India 2026</span>
          <span aria-hidden="true" className="text-desk-tertiary">•</span>
          <span className="font-mono text-[11px] text-desk-tertiary">Team IMMORTAL · v0.1.0</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <PrivacyNote compact />
          {feedbackUrl.length > 0 && (
            <a
              href={feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand underline decoration-brand/40 underline-offset-4 hover:text-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
            >
              Give feedback (1 minute)
            </a>
          )}
          <button
            type="button"
            onClick={onOpenExplainer}
            className="font-medium text-brand underline decoration-brand/40 underline-offset-4 hover:text-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
          >
            How BriefReady avoids guessing
          </button>
        </div>
      </div>
    </footer>
  );
}
