import { CheckCircle2, X } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
}

interface ToastProps {
  toasts: readonly ToastItem[];
  onDismiss: (id: number) => void;
}

export function Toast({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-20 right-4 z-50 sm:bottom-6 sm:right-6 flex flex-col gap-2 max-w-sm"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-confirmed-border bg-desk-surface px-4 py-2.5 text-sm font-medium text-desk-ink desk-shadow transition-all duration-150 motion-reduce:transition-none"
        >
          <CheckCircle2
            className="h-4 w-4 text-confirmed-text shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{item.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(item.id)}
            aria-label="Dismiss notification"
            className="ml-auto rounded p-0.5 text-desk-tertiary hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
