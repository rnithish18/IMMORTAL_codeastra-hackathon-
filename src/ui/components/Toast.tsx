import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-20 right-4 z-50 sm:bottom-6 sm:right-6 flex items-center gap-2.5 rounded-xl border border-confirmed-border bg-desk-surface px-4 py-2.5 text-sm font-medium text-desk-ink desk-shadow"
    >
      <CheckCircle2 className="h-4 w-4 text-confirmed-text shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-0.5 text-desk-tertiary hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}
