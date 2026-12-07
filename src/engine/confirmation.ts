import type { Finding, FindingSource, QuestionItem } from './types';

export interface ConfirmationRow {
  id: string;
  category: string;
  topic: string;
  quote: string;
  source?: FindingSource;
  status: 'pending' | 'correct' | 'needs-change';
}

export interface ConfirmationSheetData {
  title: string;
  confirmedRows: ConfirmationRow[];
  questions: readonly QuestionItem[];
  disclaimer: string;
}

export interface ConfirmationBranding {
  yourName: string;
  tagline: string;
  clientName: string;
  projectName: string;
  accentId: string;
}

export interface AccentPreset {
  id: string;
  label: string;
  hex: string;
  softHex: string;
}

// 6 high-contrast accessible accent colors (>= 7:1 contrast with white text)
export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'teal', label: 'Evidence Teal', hex: '#14534A', softHex: '#E4F0ED' },
  { id: 'slate', label: 'Deep Slate', hex: '#1E293B', softHex: '#F1F5F9' },
  { id: 'indigo', label: 'Indigo Ink', hex: '#312E81', softHex: '#EEF2FF' },
  { id: 'terracotta', label: 'Terracotta', hex: '#9A3412', softHex: '#FFF7ED' },
  { id: 'olive', label: 'Forest Olive', hex: '#3F6212', softHex: '#F7FEE7' },
  { id: 'plum', label: 'Charcoal Plum', hex: '#581C87', softHex: '#FAF5FF' },
];

export const DEFAULT_BRANDING: ConfirmationBranding = {
  yourName: '',
  tagline: '',
  clientName: '',
  projectName: '',
  accentId: 'teal',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const CONFIRMATION_DISCLAIMER =
  'This is a draft for confirmation. Nothing here is agreed until you confirm it.';

/**
 * Generates the client-facing Confirmation Sheet strictly from Confirmed findings
 * (never emitting Unclear or Missing items as understood facts) plus prioritized questions.
 */
export function buildConfirmationSheet(
  findings: readonly Finding[],
  questions: readonly QuestionItem[],
): ConfirmationSheetData {
  const confirmedOnly = findings.filter(
    (f): f is Finding & { quote: string } =>
      f.label === 'confirmed' && typeof f.quote === 'string' && f.quote.length > 0,
  );

  const confirmedRows: ConfirmationRow[] = confirmedOnly.map((f) => ({
    id: `confirm:${f.id}`,
    category: f.category,
    topic: f.topic,
    quote: f.quote,
    source: f.source,
    status: 'pending',
  }));

  return {
    title: 'Project confirmation',
    confirmedRows,
    questions,
    disclaimer: CONFIRMATION_DISCLAIMER,
  };
}

export function exportConfirmationSheetMarkdown(
  sheet: ConfirmationSheetData,
  statuses?: ReadonlyMap<string, 'pending' | 'correct' | 'needs-change'>,
): string {
  const lines: string[] = [
    `# ${sheet.title}`,
    '',
    '## 1. What we understood (in your words)',
    '',
  ];

  if (sheet.confirmedRows.length === 0) {
    lines.push('_No explicit deliverables, dates, or constraints were confirmed yet._');
  } else {
    lines.push('| Category | Your exact wording | Confirmation |');
    lines.push('|---|---|---|');
    for (const row of sheet.confirmedRows) {
      const st = statuses?.get(row.id) ?? row.status;
      const mark =
        st === 'correct'
          ? '[x] Correct  [ ] Needs change'
          : st === 'needs-change'
            ? '[ ] Correct  [x] Needs change'
            : '[ ] Correct  [ ] Needs change';
      const safeQuote = row.quote.replace(/\|/g, '\\|').replace(/\n+/g, ' ');
      lines.push(`| ${row.category} | "${safeQuote}" | ${mark} |`);
    }
  }

  lines.push('', '## 2. Decisions we need from you', '');
  if (sheet.questions.length === 0) {
    lines.push('_No open decisions remaining._');
  } else {
    sheet.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. **[P${q.priority}]** ${q.question}`);
      lines.push('   - Answer: ______________________________');
      lines.push("   - [ ] I'll answer by message");
    });
  }

  lines.push(
    '',
    '---',
    '',
    '**Prepared by:** ____________________   **Date:** ____________',
    '',
    '**Client name:** ____________________   **Date:** ____________',
    '',
    `> ${sheet.disclaimer}`,
  );

  return lines.join('\n');
}

/**
 * Generates a single self-contained, zero-external-request, print-ready HTML
 * confirmation sheet containing ONLY Confirmed client quotes and open questions.
 */
export function exportConfirmationSheetHtml(
  sheet: ConfirmationSheetData,
  branding: ConfirmationBranding = DEFAULT_BRANDING,
  statuses?: ReadonlyMap<string, 'pending' | 'correct' | 'needs-change'>,
): string {
  const preset =
    ACCENT_PRESETS.find((p) => p.id === branding.accentId) ?? ACCENT_PRESETS[0]!;
  const titleText = branding.projectName.trim()
    ? `${branding.projectName.trim()} — Project confirmation`
    : sheet.title;

  const metaParts: string[] = [];
  if (branding.yourName.trim()) metaParts.push(`Prepared by: ${escapeHtml(branding.yourName.trim())}`);
  if (branding.clientName.trim()) metaParts.push(`Client: ${escapeHtml(branding.clientName.trim())}`);

  const rowsHtml =
    sheet.confirmedRows.length === 0
      ? '<p class="empty-box">No explicit deliverables, dates, or constraints have been confirmed yet.</p>'
      : `<table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Your exact wording</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${sheet.confirmedRows
              .map((row) => {
                const st = statuses?.get(row.id) ?? row.status;
                const badge =
                  st === 'correct'
                    ? '&#9745; Correct &nbsp; &#9744; Needs change'
                    : st === 'needs-change'
                      ? '&#9744; Correct &nbsp; &#9745; Needs change'
                      : '&#9744; Correct &nbsp; &#9744; Needs change';
                return `<tr>
                  <td class="cat">${escapeHtml(row.category)}</td>
                  <td class="quote">&ldquo;${escapeHtml(row.quote)}&rdquo;</td>
                  <td class="status">${badge}</td>
                </tr>`;
              })
              .join('\n')}
          </tbody>
        </table>`;

  const questionsHtml =
    sheet.questions.length === 0
      ? '<p class="settled-box">All key project decisions appear confirmed.</p>'
      : `<ol class="questions">
          ${sheet.questions
            .map(
              (q) => `<li>
                <div class="q-text"><span class="q-prio">[P${q.priority}]</span> ${escapeHtml(q.question)}</div>
                <div class="answer-line">Answer: ____________________________________________ &nbsp; &#9744; I&#39;ll reply by message</div>
              </li>`,
            )
            .join('\n')}
        </ol>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleText)}</title>
  <style>
    :root { --accent: ${preset.hex}; --accent-soft: ${preset.softHex}; }
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 32px 20px;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: #171614; background: #f6f4ef; line-height: 1.55;
    }
    .sheet {
      max-width: 780px; margin: 0 auto; background: #ffffff;
      border: 1px solid #dfd9cc; border-top: 6px solid var(--accent);
      border-radius: 14px; padding: 32px;
    }
    .brand-bar {
      display: flex; justify-content: space-between; align-items: baseline;
      flex-wrap: wrap; gap: 8px; margin-bottom: 12px;
    }
    .studio-name { font-weight: 700; font-size: 14px; color: var(--accent); }
    .tagline { font-size: 12px; color: #4e4a42; }
    h1 {
      margin: 0 0 6px; font-family: Georgia, Cambria, serif;
      font-size: 26px; line-height: 1.2; color: #171614;
    }
    .meta { font-size: 13px; color: #4e4a42; margin: 0 0 18px; }
    h2 {
      margin: 24px 0 10px; font-size: 15px; color: var(--accent);
      border-bottom: 1px solid #dfd9cc; padding-bottom: 4px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border: 1px solid #dfd9cc; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: var(--accent-soft); color: #171614; font-weight: 600; }
    td.cat { text-transform: capitalize; white-space: nowrap; color: #4e4a42; }
    td.quote { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    td.status { white-space: nowrap; font-size: 12px; color: #4e4a42; }
    .empty-box {
      padding: 12px; border: 1.5px dashed #dfaa4c; background: #fdf2dc;
      border-radius: 8px; font-size: 13px; color: #844702;
    }
    .settled-box {
      padding: 12px; border: 1px solid #6db89f; background: #e6f4ee;
      border-radius: 8px; font-size: 13px; color: #0f5a43;
    }
    ol.questions { padding-left: 20px; margin: 0; }
    ol.questions li {
      margin-bottom: 14px; padding: 10px 12px;
      border: 1px solid #dfd9cc; border-radius: 8px; background: #fcfbf7;
    }
    .q-text { font-size: 13px; font-weight: 500; }
    .q-prio { color: var(--accent); font-family: ui-monospace, monospace; font-weight: 700; }
    .answer-line { margin-top: 8px; font-size: 12px; color: #4e4a42; }
    .signoff {
      margin-top: 26px; padding-top: 16px; border-top: 1px solid #dfd9cc;
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; font-size: 12px;
    }
    .disclaimer {
      margin-top: 16px; font-size: 11px; color: #4e4a42;
      background: #eeebe2; padding: 10px 12px; border-radius: 8px;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { border: none; border-top: 4px solid var(--accent); padding: 12px 0; }
    }
  </style>
</head>
<body>
  <main class="sheet">
    ${
      branding.yourName.trim() || branding.tagline.trim()
        ? `<div class="brand-bar">
            <span class="studio-name">${escapeHtml(branding.yourName.trim())}</span>
            <span class="tagline">${escapeHtml(branding.tagline.trim())}</span>
          </div>`
        : ''
    }
    <h1>${escapeHtml(titleText)}</h1>
    ${metaParts.length > 0 ? `<p class="meta">${metaParts.join(' &middot; ')}</p>` : ''}
    <p class="meta">Please verify what we understood in your words and answer the open decisions below.</p>

    <h2>1. What we understood (in your words)</h2>
    ${rowsHtml}

    <h2>2. Decisions we need from you</h2>
    ${questionsHtml}

    <div class="signoff">
      <div><strong>Prepared by:</strong> ${branding.yourName.trim() ? escapeHtml(branding.yourName.trim()) : '____________________'} &nbsp; <strong>Date:</strong> __________</div>
      <div><strong>Client name:</strong> ${branding.clientName.trim() ? escapeHtml(branding.clientName.trim()) : '____________________'} &nbsp; <strong>Date:</strong> __________</div>
    </div>
    <p class="disclaimer">${escapeHtml(sheet.disclaimer)}</p>
  </main>
</body>
</html>
`;
}
