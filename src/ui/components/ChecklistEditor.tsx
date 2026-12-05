import { useState } from 'react';
import { CheckCircle2, CircleDashed, Plus, Trash2 } from 'lucide-react';
import { TO_BE_CONFIRMED } from '../../engine/brief';
import { exportChecklistMarkdown } from '../../engine/export';
import type { ChecklistItem } from '../../engine/types';
import { CopyButton } from './CopyButton';

interface ChecklistEditorProps {
  items: readonly ChecklistItem[];
  onToggle: (id: string) => void;
  onEdit: (id: string, text: string) => void;
  onAdd: (text: string, group: 'confirmed' | 'needs-answer') => void;
  onRemove: (id: string) => void;
  onCopied: (msg: string) => void;
}

export function ChecklistEditor({
  items,
  onToggle,
  onEdit,
  onAdd,
  onRemove,
  onCopied,
}: ChecklistEditorProps) {
  const [newItemText, setNewItemText] = useState('');
  const [newItemGroup, setNewItemGroup] = useState<'confirmed' | 'needs-answer'>('confirmed');

  const confirmedItems = items.filter((i) => i.group === 'confirmed');
  const needsAnswerItems = items.filter((i) => i.group === 'needs-answer');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAdd(trimmed, newItemGroup);
    setNewItemText('');
  };

  const md = exportChecklistMarkdown(items);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-desk-ink">
            Deliverables &amp; Open Decisions Checklist
          </p>
          <p className="text-xs text-desk-secondary tabular-nums">
            {confirmedItems.filter((i) => i.checked).length} of {confirmedItems.length} confirmed
            items ticked · {needsAnswerItems.length} needing client answer
          </p>
        </div>

        <CopyButton
          text={md}
          label="Copy checklist"
          onCopied={onCopied}
          ariaLabel="Copy checklist markdown"
        />
      </div>

      {/* Add item bar */}
      <form
        onSubmit={handleAddSubmit}
        className="no-print flex flex-col gap-2 rounded-xl border border-desk-border bg-desk-paper p-3 sm:flex-row sm:items-center"
      >
        <label htmlFor="new-checklist-item" className="sr-only">
          Add checklist item
        </label>
        <input
          id="new-checklist-item"
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Add a checklist item..."
          className="flex-1 rounded-lg border border-desk-border bg-desk-surface px-3 py-1.5 text-sm text-desk-ink placeholder:text-desk-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
        />

        <div className="flex items-center gap-2">
          <label htmlFor="new-checklist-group" className="sr-only">
            Checklist group
          </label>
          <select
            id="new-checklist-group"
            value={newItemGroup}
            onChange={(e) =>
              setNewItemGroup(e.target.value === 'needs-answer' ? 'needs-answer' : 'confirmed')
            }
            className="rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs font-medium text-desk-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="confirmed">Confirmed scope</option>
            <option value="needs-answer">Needs client answer</option>
          </select>

          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            Add
          </button>
        </div>
      </form>

      {/* Group 1: Confirmed Deliverables & Features */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-confirmed-text" strokeWidth={1.75} aria-hidden="true" />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-confirmed-text">
            Confirmed deliverables &amp; features ({confirmedItems.length})
          </h3>
        </div>

        {confirmedItems.length === 0 ? (
          <div className="gap-hatch rounded-xl border border-dashed border-unclear-border p-4 text-sm text-desk-secondary">
            {TO_BE_CONFIRMED} — no explicit deliverables or features extracted yet.
          </div>
        ) : (
          <ul className="space-y-2" aria-label="Confirmed checklist items">
            {confirmedItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border border-desk-border bg-desk-paper px-3 py-2"
              >
                <input
                  id={`chk-${item.id}`}
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggle(item.id)}
                  aria-label={`Mark "${item.text}" complete`}
                  className="h-4 w-4 rounded border-desk-border accent-[var(--brand-primary)] cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  aria-label="Edit checklist item text"
                  value={item.text}
                  onChange={(e) => onEdit(item.id, e.target.value)}
                  className={`flex-1 bg-transparent text-sm text-desk-ink focus:outline-none focus:ring-1 focus:ring-brand rounded px-1.5 py-0.5 ${
                    item.checked ? 'line-through text-desk-tertiary' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove "${item.text}"`}
                  className="no-print rounded-lg p-1 text-desk-tertiary hover:bg-desk-muted hover:text-missing-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Group 2: Needs Client Answer */}
      <div className="space-y-2.5 pt-2 border-t border-desk-border">
        <div className="flex items-center gap-2">
          <CircleDashed className="h-4 w-4 text-missing-text" strokeWidth={1.75} aria-hidden="true" />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-missing-text">
            Needs client answer ({needsAnswerItems.length})
          </h3>
        </div>

        {needsAnswerItems.length === 0 ? (
          <p className="rounded-xl border border-confirmed-border bg-confirmed-bg/40 p-3 text-xs text-confirmed-text">
            No open client questions remaining in checklist.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Needs client answer checklist items">
            {needsAnswerItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border border-dashed border-missing-border bg-missing-bg/30 px-3 py-2"
              >
                <input
                  id={`chk-${item.id}`}
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggle(item.id)}
                  aria-label={`Mark open question "${item.text}" resolved`}
                  className="h-4 w-4 rounded border-desk-border accent-[var(--brand-primary)] cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  aria-label="Edit open checklist item"
                  value={item.text}
                  onChange={(e) => onEdit(item.id, e.target.value)}
                  className={`flex-1 bg-transparent text-sm text-desk-ink focus:outline-none focus:ring-1 focus:ring-brand rounded px-1.5 py-0.5 ${
                    item.checked ? 'line-through text-desk-tertiary' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove "${item.text}"`}
                  className="no-print rounded-lg p-1 text-desk-tertiary hover:bg-desk-muted hover:text-missing-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
