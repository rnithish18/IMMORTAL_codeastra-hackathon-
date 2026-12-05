import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-desk-border bg-desk-surface p-6 desk-shadow"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-unclear-border bg-unclear-bg px-2.5 py-0.5 text-xs font-medium text-unclear-text">
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          Unsaved manual edits
        </div>

        <h2 id="confirm-modal-title" className="mt-3 font-display text-xl font-semibold text-desk-ink">
          {title}
        </h2>
        <p id="confirm-modal-desc" className="mt-1.5 text-sm text-desk-secondary">
          {description}
        </p>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-desk-border bg-desk-surface px-4 py-2 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
