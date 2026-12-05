import { Command, FileText, HelpCircle, Moon, ShieldCheck, Sun } from 'lucide-react';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenExplainer: () => void;
  onOpenShortcuts?: () => void;
  onOpenCommandPalette?: () => void;
  onLogoClick?: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  onOpenExplainer,
  onOpenShortcuts,
  onOpenCommandPalette,
  onLogoClick,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-desk-border bg-desk-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
                <span className="font-display text-lg font-bold tracking-tight text-desk-ink">
                  BriefReady
                </span>
                <span className="hidden sm:inline-block rounded-full border border-desk-border bg-desk-surface px-2 py-0.5 font-mono text-[11px] font-medium text-desk-tertiary">
                  Evidence Desk
                </span>
              </span>
            </span>
          </button>
        </div>

        <nav aria-label="Primary actions" className="flex items-center gap-1.5 sm:gap-2">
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
