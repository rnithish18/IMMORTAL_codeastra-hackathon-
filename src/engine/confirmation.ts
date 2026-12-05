import type { Finding, QuestionItem } from './types';

export interface ConfirmationRow {
  id: string;
  category: string;
  topic: string;
  quote: string;
  status: 'pending' | 'correct' | 'needs-change';
}

export interface ConfirmationSheetData {
  title: string;
  confirmedRows: ConfirmationRow[];
  questions: readonly QuestionItem[];
  disclaimer: string;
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
