import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextWithFallback } from '../utils/clipboard';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  onCopied?: (msg: string) => void;
  className?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  onCopied,
  className = '',
  size = 'sm',
  ariaLabel,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(text);
    setCopied(true);
    onCopied?.(ok ? `${label} copied to clipboard` : 'Copied (fallback clipboard)');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const padding = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-xs';

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={ariaLabel ?? label}
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium transition-all duration-100 active:scale-[0.985] motion-reduce:transform-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${padding} ${
        copied
          ? 'border-confirmed-border bg-confirmed-bg text-confirmed-text'
          : 'border-desk-border bg-desk-surface text-desk-secondary hover:bg-desk-muted hover:text-desk-ink'
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
