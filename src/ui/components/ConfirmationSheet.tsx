import { useState } from 'react';
import { Download, FileCheck2, Palette, Printer, SlidersHorizontal } from 'lucide-react';
import {
  ACCENT_PRESETS,
  buildConfirmationSheet,
  DEFAULT_BRANDING,
  exportConfirmationSheetHtml,
  exportConfirmationSheetMarkdown,
  type ConfirmationBranding,
} from '../../engine/confirmation';
import type { Finding, QuestionItem } from '../../engine/types';
import { CopyButton } from './CopyButton';

interface ConfirmationSheetProps {
  findings: readonly Finding[];
  questions: readonly QuestionItem[];
  onCopied: (msg: string) => void;
  onExportMd: (filename: string, content: string) => void;
  onExportHtml?: (filename: string, content: string) => void;
}

export function ConfirmationSheet({
  findings,
  questions,
  onCopied,
  onExportMd,
  onExportHtml,
}: ConfirmationSheetProps) {
  const sheet = buildConfirmationSheet(findings, questions);
  const [statuses, setStatuses] = useState<
    Map<string, 'pending' | 'correct' | 'needs-change'>
  >(() => new Map());
  const [showBranding, setShowBranding] = useState(false);
  const [branding, setBranding] = useState<ConfirmationBranding>(DEFAULT_BRANDING);

  const activePreset =
    ACCENT_PRESETS.find((p) => p.id === branding.accentId) ?? ACCENT_PRESETS[0]!;
  const markdown = exportConfirmationSheetMarkdown(sheet, statuses);
  const htmlExport = exportConfirmationSheetHtml(sheet, branding, statuses);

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
          <button
            type="button"
            onClick={() => setShowBranding((v) => !v)}
            aria-expanded={showBranding}
            className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-xs font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Customize branding
          </button>
          <CopyButton
            text={markdown}
            label="Copy sheet"
            onCopied={onCopied}
            ariaLabel="Copy sheet as markdown"
          />
          {onExportHtml && (
            <button
              type="button"
              onClick={() => onExportHtml('project-confirmation.html', htmlExport)}
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-[var(--on-brand)] hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download .html
            </button>
          )}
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

      {/* Optional Branded Export Customization */}
      {showBranding && (
        <div
          aria-label="Confirmation sheet branding settings"
          className="no-print rounded-xl border border-desk-border bg-desk-paper p-4 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="brand-studio-name" className="block text-[11px] font-medium text-desk-secondary">
                Your name or studio (optional)
              </label>
              <input
                id="brand-studio-name"
                type="text"
                value={branding.yourName}
                onChange={(e) => setBranding((b) => ({ ...b, yourName: e.target.value }))}
                placeholder="e.g. Studio Kavya"
                className="mt-1 w-full rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs text-desk-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </div>
            <div>
              <label htmlFor="brand-tagline" className="block text-[11px] font-medium text-desk-secondary">
                Short tagline (optional)
              </label>
              <input
                id="brand-tagline"
                type="text"
                value={branding.tagline}
                onChange={(e) => setBranding((b) => ({ ...b, tagline: e.target.value }))}
                placeholder="e.g. Web & product engineering"
                className="mt-1 w-full rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs text-desk-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </div>
            <div>
              <label htmlFor="brand-client-name" className="block text-[11px] font-medium text-desk-secondary">
                Client name (optional)
              </label>
              <input
                id="brand-client-name"
                type="text"
                value={branding.clientName}
                onChange={(e) => setBranding((b) => ({ ...b, clientName: e.target.value }))}
                placeholder="e.g. Asha Bakery"
                className="mt-1 w-full rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs text-desk-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </div>
            <div>
              <label htmlFor="brand-project-name" className="block text-[11px] font-medium text-desk-secondary">
                Project name (optional)
              </label>
              <input
                id="brand-project-name"
                type="text"
                value={branding.projectName}
                onChange={(e) => setBranding((b) => ({ ...b, projectName: e.target.value }))}
                placeholder="e.g. Bakery Online Store v1"
                className="mt-1 w-full rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1.5 text-xs text-desk-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-desk-secondary">
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              Accent color:
            </span>
            {ACCENT_PRESETS.map((preset) => {
              const selected = branding.accentId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Accent preset ${preset.label}`}
                  onClick={() => setBranding((b) => ({ ...b, accentId: preset.id }))}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    selected
                      ? 'border-brand bg-desk-surface text-desk-ink ring-1 ring-brand'
                      : 'border-desk-border bg-desk-surface text-desk-secondary hover:text-desk-ink'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  />
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Printable sheet surface */}
      <article
        aria-label="Project confirmation sheet"
        style={{ borderTopWidth: '4px', borderTopColor: activePreset.hex }}
        className="rounded-2xl border border-desk-border bg-desk-paper p-5 sm:p-6 space-y-6"
      >
        <header className="border-b border-desk-border pb-4">
          {(branding.yourName.trim() || branding.tagline.trim()) && (
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold" style={{ color: activePreset.hex }}>
                {branding.yourName.trim()}
              </span>
              <span className="text-desk-secondary">{branding.tagline.trim()}</span>
            </div>
          )}
          <div className="flex items-center gap-2" style={{ color: activePreset.hex }}>
            <FileCheck2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-desk-ink">
              {branding.projectName.trim()
                ? `${branding.projectName.trim()} — ${sheet.title}`
                : sheet.title}
            </h2>
          </div>
          {(branding.yourName.trim() || branding.clientName.trim()) && (
            <p className="mt-1 text-xs text-desk-secondary">
              {branding.yourName.trim() && <>Prepared by {branding.yourName.trim()}</>}
              {branding.yourName.trim() && branding.clientName.trim() && ' · '}
              {branding.clientName.trim() && <>Client: {branding.clientName.trim()}</>}
            </p>
          )}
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
                          <span>&ldquo;{row.quote}&rdquo;</span>
                          {row.source === 'user' && (
                            <span className="ml-2 inline-flex items-center rounded-full border border-brand/40 bg-brand-soft px-1.5 py-0.5 font-sans text-[10px] font-semibold text-brand">
                              Confirmed by you
                            </span>
                          )}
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
                    <span className="font-mono">[ ] I&apos;ll answer by message</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Sign-off + mandatory disclaimer */}
        <footer className="border-t border-desk-border pt-4 space-y-3 text-xs text-desk-secondary">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="font-medium text-desk-ink">Prepared by:</span>{' '}
              {branding.yourName.trim() || '______________________'} · Date: __________
            </div>
            <div>
              <span className="font-medium text-desk-ink">Client name:</span>{' '}
              {branding.clientName.trim() || '______________________'} · Date: __________
            </div>
          </div>
          <p className="rounded-lg bg-desk-muted/70 px-3 py-2 text-[11px] font-medium text-desk-ink">
            {sheet.disclaimer}
          </p>
        </footer>
      </article>
    </div>
  );
}
