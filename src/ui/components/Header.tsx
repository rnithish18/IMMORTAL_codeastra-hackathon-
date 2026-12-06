import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Command,
  FileText,
  HelpCircle,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type { PrivacySnapshot } from '../utils/privacyMonitor';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenExplainer: () => void;
  onOpenShortcuts?: () => void;
  onOpenCommandPalette?: () => void;
  onLogoClick?: () => void;
  privacySnapshot?: PrivacySnapshot;
}

const DEFAULT_PRIVACY: PrivacySnapshot = {
  monitoringActive: false,
  requestCount: 0,
  observedUrls: [],
};

export function Header({
  theme,
  onToggleTheme,
  onOpenExplainer,
  onOpenShortcuts,
  onOpenCommandPalette,
  onLogoClick,
  privacySnapshot = DEFAULT_PRIVACY,
}: HeaderProps) {
  const [trustOpen, setTrustOpen] = useState(false);
  const trustWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!trustOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTrustOpen(false);
    };
    const handleClick = (e: MouseEvent) => {
      if (trustWrapRef.current && !trustWrapRef.current.contains(e.target as Node)) {
        setTrustOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClick);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClick);
    };
  }, [trustOpen]);

  const count = privacySnapshot.requestCount;
  const isClean = count === 0;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-desk-border bg-desk-bg/95">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onLogoClick}
            className="group flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-[var(--on-brand)] shadow-sm transition-transform group-hover:scale-[1.03]">
              <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-desk-ink whitespace-nowrap">
                  BriefReady
                </span>
                <span className="hidden md:inline-block rounded-full border border-desk-border bg-desk-surface px-2 py-0.5 font-mono text-[11px] font-medium text-desk-tertiary">
                  Evidence Desk
                </span>
              </span>
            </span>
          </button>
        </div>

        <nav aria-label="Primary actions" className="flex items-center gap-1.5 sm:gap-2">
          {/* Verifiable Trust Meter */}
          <div className="relative" ref={trustWrapRef}>
            <button
              type="button"
              onClick={() => setTrustOpen((v) => !v)}
              aria-expanded={trustOpen}
              aria-haspopup="dialog"
              aria-label={
                isClean
                  ? '0 requests sent with your text (click for measurement details)'
                  : `${count} requests sent after analysis`
              }
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand tabular-nums ${
                isClean
                  ? 'border-confirmed-border bg-confirmed-bg/80 text-confirmed-text hover:bg-confirmed-bg'
                  : 'border-missing-border bg-missing-bg text-missing-text'
              }`}
            >
              <Lock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden lg:inline">
                {isClean ? '0 requests sent with your text' : `${count} requests sent after analysis`}
              </span>
              <span className="lg:hidden">
                {isClean ? '0 requests' : `${count} sent`}
              </span>
            </button>

            {trustOpen && (
              <div
                role="dialog"
                aria-label="How network privacy is measured"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-desk-border bg-desk-surface p-4 text-left desk-shadow z-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-confirmed-text" strokeWidth={1.75} aria-hidden="true" />
                    <h2 className="text-xs font-semibold text-desk-ink">
                      How is this measured?
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTrustOpen(false)}
                    aria-label="Close privacy measurement popover"
                    className="rounded p-1 text-desk-secondary hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 font-mono text-xs font-semibold text-confirmed-text tabular-nums">
                  {isClean
                    ? '0 requests observed with your text'
                    : `${count} request(s) observed after text entry`}
                </p>

                <p className="mt-2 text-xs text-desk-secondary leading-relaxed">
                  BriefReady attaches a live browser{' '}
                  <code className="font-mono text-[11px] text-desk-ink">
                    PerformanceObserver
                  </code>{' '}
                  on <code className="font-mono text-[11px] text-desk-ink">resource</code> timing
                  plus <code className="font-mono text-[11px] text-desk-ink">fetch</code> and{' '}
                  <code className="font-mono text-[11px] text-desk-ink">XMLHttpRequest</code> hooks
                  once you paste or review text.
                </p>

                <p className="mt-2 text-[11px] text-desk-tertiary leading-relaxed">
                  Page assets loaded before analysis (HTML, CSS, self-hosted fonts), same-origin static code chunks without query strings, and local in-browser{' '}
                  <code className="font-mono">blob:</code> file downloads are excluded. Any unexpected request increments this count honestly.
                </p>

                {privacySnapshot.observedUrls.length > 0 && (
                  <ul className="mt-2 max-h-24 overflow-y-auto rounded-lg border border-missing-border bg-missing-bg/50 p-2 font-mono text-[10px] text-missing-text">
                    {privacySnapshot.observedUrls.map((u, idx) => (
                      <li key={idx} className="truncate">
                        {u}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenExplainer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-confirmed-text" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden md:inline">How it avoids guessing</span>
            <span className="md:hidden">Guarantees</span>
          </button>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Open command palette, Ctrl K"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Command className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <kbd className="font-mono text-[11px] text-desk-tertiary">Ctrl K</kbd>
            </button>
          )}

          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              aria-label="Keyboard shortcuts"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-desk-border bg-desk-surface text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <HelpCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-desk-border bg-desk-surface text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-unclear-text" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
