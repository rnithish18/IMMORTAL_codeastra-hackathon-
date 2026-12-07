import { useEffect, useRef, useState } from 'react';
import { BookOpen, Download, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  exportCustomWordsJson,
  MAX_CUSTOM_WORDS,
  parseAndValidateCustomWordsJson,
  sanitizeCustomTerm,
} from '../utils/customDictionary';

interface MyWordsModalProps {
  open: boolean;
  words: readonly string[];
  onChangeWords: (next: string[]) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function MyWordsModal({
  open,
  words,
  onChangeWords,
  onClearAll,
  onClose,
}: MyWordsModalProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = sanitizeCustomTerm(draft);
    if (!valid) {
      setError('Enter 2–60 plain-text characters (no HTML tags).');
      return;
    }
    if (words.some((w) => w.toLowerCase() === valid.toLowerCase())) {
      setError('That phrase is already in your dictionary.');
      return;
    }
    if (words.length >= MAX_CUSTOM_WORDS) {
      setError(`You can store at most ${MAX_CUSTOM_WORDS} phrases.`);
      return;
    }
    setError(null);
    onChangeWords([...words, valid]);
    setDraft('');
  };

  const handleExport = () => {
    const json = exportCustomWordsJson(words);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'briefready-my-words.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = parseAndValidateCustomWordsJson(text);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onChangeWords(res.words);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-words-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-desk-border bg-desk-surface p-5 desk-shadow space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2 id="my-words-title" className="font-display text-lg font-bold text-desk-ink">
                My words — personal vague-word dictionary
              </h2>
              <p className="text-xs text-desk-secondary">
                Phrases here are flagged as Unclear with <span className="font-mono">matchedBy: your dictionary</span>. Stored only in this browser&apos;s <span className="font-mono">localStorage</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My words dictionary"
            className="rounded-lg p-1.5 text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <label htmlFor="my-words-input" className="sr-only">
            Add vague phrase to watch for
          </label>
          <input
            id="my-words-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder='e.g. "quick tweak" or "make it pop"'
            className="min-w-0 flex-1 rounded-xl border border-desk-border bg-desk-paper px-3 py-2 text-xs text-desk-ink placeholder:text-desk-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add phrase
          </button>
        </form>

        {error && (
          <p role="alert" className="text-xs font-medium text-missing-text">
            {error}
          </p>
        )}

        <div className="max-h-52 overflow-y-auto rounded-xl border border-desk-border bg-desk-paper p-3">
          {words.length === 0 ? (
            <p className="text-xs text-desk-tertiary text-center py-4">
              No personal phrases added yet.
            </p>
          ) : (
            <ul aria-label="Saved personal phrases" className="flex flex-wrap gap-2">
              {words.map((word) => (
                <li
                  key={word}
                  className="inline-flex items-center gap-1.5 rounded-full border border-unclear-border bg-unclear-bg px-2.5 py-1 font-mono text-xs text-unclear-text"
                >
                  <span>{word}</span>
                  <button
                    type="button"
                    aria-label={`Remove "${word}"`}
                    onClick={() => onChangeWords(words.filter((w) => w !== word))}
                    className="rounded-full p-0.5 hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-desk-border">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={words.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-paper px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-paper px-2.5 py-1.5 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label="Import My words JSON"
              onChange={(e) => void handleImportFile(e)}
              className="sr-only"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              onClearAll();
            }}
            disabled={words.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-missing-border bg-missing-bg px-2.5 py-1.5 text-xs font-medium text-missing-text hover:opacity-90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete all
          </button>
        </div>
      </div>
    </div>
  );
}
