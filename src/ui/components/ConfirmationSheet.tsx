import { useState } from 'react';
import { Download, FileCheck2, Printer } from 'lucide-react';
import {
  buildConfirmationSheet,
  exportConfirmationSheetMarkdown,
} from '../../engine/confirmation';
import type { Finding, QuestionItem } from '../../engine/types';
import { CopyButton } from './CopyButton';

interface ConfirmationSheetProps {
  findings: readonly Finding[];
  questions: readonly QuestionItem[];
  onCopied: (msg: string) => void;
  onExportMd: (filename: string, content: string) => void;
}

export function ConfirmationSheet({
  findings,
  questions,
  onCopied,
  onExportMd,
}: ConfirmationSheetProps) {
  const sheet = buildConfirmationSheet(findings, questions);
  const [statuses, setStatuses] = useState<
    Map<string, 'pending' | 'correct' | 'needs-change'>
  >(() => new Map());

  const markdown = exportConfirmationSheetMarkdown(sheet, statuses);

  const toggleStatus = (rowId: string, next: 'correct' | 'needs-change') => {
    setStatuses((prev) => {
      const updated = new Map(prev);
      updated.set(rowId, prev.get(rowId) === next ? 'pending' : next);
      return updated;
    });
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-desk-ink">
            Client-Facing Confirmation Sheet
          </p>
          <p className="text-xs text-desk-secondary">
            Contains ONLY your client&apos;s Confirmed quotes and open questions — never guesses or unclear terms as facts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <CopyButton
            text={markdown}
            label="Copy sheet"
            onCopied={onCopied}
            ariaLabel="Copy confirmation sheet markdown"
          />
          <button
            type="button"
            onClick={() => onExportMd('project-confirmation.md', markdown)}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Printable sheet surface */}
      <article
        aria-label="Project confirmation sheet"
        className="rounded-2xl border border-desk-border bg-desk-paper p-5 sm:p-6 space-y-6"
      >
        <header className="border-b border-desk-border pb-4">
          <div className="flex items-center gap-2 text-brand">
            <FileCheck2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-desk-ink">
              {sheet.title}
            </h2>
          </div>
          <p className="mt-1 text-xs text-desk-secondary">
            Please verify what we captured from your message and answer the open decisions below.
          </p>
        </header>

        {/* Section 1: Confirmed only */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-desk-ink">
            1. What we understood (in your words)
          </h3>

          {sheet.confirmedRows.length === 0 ? (
            <div className="gap-hatch rounded-xl border border-dashed border-unclear-border p-4 text-xs text-desk-secondary">
              No explicit deliverables, dates, or constraints have been confirmed yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-desk-border">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-desk-muted/70 text-desk-secondary">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Item</th>
                    <th className="px-3 py-2 font-semibold">Your exact wording</th>
                    <th className="px-3 py-2 font-semibold">Confirm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-desk-border bg-desk-surface">
                  {sheet.confirmedRows.map((row) => {
                    const st = statuses.get(row.id) ?? 'pending';
                    return (
                      <tr key={row.id}>
                        <td className="px-3 py-2.5 font-medium capitalize text-desk-secondary whitespace-nowrap">
                          {row.category}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-desk-ink">
                          &ldquo;{row.quote}&rdquo;
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={st === 'correct'}
                                onChange={() => toggleStatus(row.id, 'correct')}
                                className="h-3.5 w-3.5 accent-[var(--confirmed-text)]"
                              />
                              <span>Correct</span>
                            </label>
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={st === 'needs-change'}
                                onChange={() => toggleStatus(row.id, 'needs-change')}
                                className="h-3.5 w-3.5 accent-[var(--unclear-text)]"
                              />
                              <span>Needs change</span>
                            </label>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 2: Open decisions */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-desk-ink">
            2. Decisions we need from you
          </h3>

          {sheet.questions.length === 0 ? (
            <p className="rounded-xl border border-confirmed-border bg-confirmed-bg/40 p-3 text-xs text-confirmed-text">
              All key project decisions are confirmed.
            </p>
          ) : (
            <ol className="space-y-3">
              {sheet.questions.map((q, idx) => (
                <li
                  key={q.id}
                  className="rounded-xl border border-desk-border bg-desk-surface p-3.5 space-y-2"
                >
                  <p className="text-xs font-medium text-desk-ink">
                    <span className="font-mono font-semibold text-brand mr-1.5">
                      {idx + 1}. [P{q.priority}]
                    </span>
                    {q.question}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-desk-tertiary">
                    <span className="flex-1 min-w-[180px] border-b border-dashed border-desk-border pb-1">
                      Answer:
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-desk-secondary">
                      <input type="checkbox" className="h-3.5 w-3.5" />
                      <span>I&apos;ll answer by message</span>
                    </label>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Footer sign-off */}
        <footer className="border-t border-desk-border pt-4 space-y-3 text-xs text-desk-secondary">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <p className="border-b border-dashed border-desk-border pb-1">
              Prepared by: _____________________ · Date: __________
            </p>
            <p className="border-b border-dashed border-desk-border pb-1">
              Client name: _____________________ · Date: __________
            </p>
          </div>
          <p className="font-medium text-desk-ink">{sheet.disclaimer}</p>
        </footer>
      </article>
    </div>
  );
}
