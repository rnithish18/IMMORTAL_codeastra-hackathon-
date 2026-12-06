import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + Enter', action: 'Run or re-run review from text box' },
  { keys: 'F', action: "Toggle What they wrote / What's settled view" },
  { keys: 'Ctrl / Cmd + K', action: 'Open command palette' },
  { keys: '?', action: 'Open keyboard shortcuts help' },
  { keys: 'Tab / Enter / Space', action: 'Select highlighted phrase or finding row' },
  { keys: 'Escape', action: 'Close open dialog or palette' },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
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
        aria-labelledby="shortcuts-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-desk-border bg-desk-surface p-6 desk-shadow"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-brand" strokeWidth={1.5} aria-hidden="true" />
            <h2 id="shortcuts-title" className="font-display text-xl font-semibold text-desk-ink">
              Keyboard shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="rounded-lg border border-desk-border p-1.5 text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-4 space-y-2.5">
          {SHORTCUTS.map((item) => (
            <li
              key={item.keys}
              className="flex items-center justify-between gap-3 rounded-xl border border-desk-border bg-desk-paper px-3.5 py-2.5 text-xs"
            >
              <span className="text-desk-secondary">{item.action}</span>
              <kbd className="rounded-md border border-desk-border bg-desk-surface px-2 py-0.5 font-mono text-[11px] font-medium text-desk-ink shrink-0">
                {item.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
