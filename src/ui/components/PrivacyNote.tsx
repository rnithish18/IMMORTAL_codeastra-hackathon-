import { ShieldCheck } from 'lucide-react';

interface PrivacyNoteProps {
  compact?: boolean;
}

export function PrivacyNote({ compact = false }: PrivacyNoteProps) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-desk-secondary">
        <ShieldCheck className="h-3.5 w-3.5 text-confirmed-text shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <span>Analysed in your browser. Nothing is uploaded.</span>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-desk-border bg-desk-surface px-3.5 py-1.5 text-xs font-medium text-desk-secondary">
      <ShieldCheck className="h-4 w-4 text-confirmed-text shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>Analysed in your browser. Nothing is uploaded.</span>
    </div>
  );
}
