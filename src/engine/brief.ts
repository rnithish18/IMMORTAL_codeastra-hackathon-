import type { BriefDocument, BriefEntry, ChecklistItem, Finding } from './types';

export const TO_BE_CONFIRMED = 'To be confirmed';

function makeBriefEntry(
  id: string,
  label: string,
  confirmedMatches: readonly Finding[],
): BriefEntry {
  const quotes: string[] = [];
  const findingIds: string[] = [];

  for (const f of confirmedMatches) {
    if (f.label !== 'confirmed' || !f.quote) continue;
    if (!quotes.includes(f.quote)) {
      quotes.push(f.quote);
    }
    findingIds.push(f.id);
  }

  const isConfirmed = quotes.length > 0;
  return {
    id,
    label,
    value: isConfirmed ? quotes.join('; ') : TO_BE_CONFIRMED,
    isConfirmed,
    findingIds,
    quotes,
  };
}

/**
 * Generates the Brief strictly from Confirmed findings ONLY (Invariant 3).
 * Unclear and Missing findings never contribute factual values; unresolved fields
 * strictly equal "To be confirmed".
 */
export function buildBrief(findings: readonly Finding[]): BriefDocument {
  const confirmedOnly = findings.filter((f) => f.label === 'confirmed');

  const deliverables = makeBriefEntry(
    'deliverables',
    'Deliverables',
    confirmedOnly.filter((f) => f.category === 'deliverable'),
  );
  const features = makeBriefEntry(
    'features',
    'Confirmed Features',
    confirmedOnly.filter((f) => f.category === 'feature'),
  );
  const constraints = makeBriefEntry(
    'constraints',
    'Constraints & Scope Bounds',
    confirmedOnly.filter((f) => f.category === 'constraint'),
  );
  const dates = makeBriefEntry(
    'dates',
    'Confirmed Dates & Deadlines',
    confirmedOnly.filter((f) => f.category === 'date'),
  );
  const responsibilities = makeBriefEntry(
    'responsibilities',
    'Responsibilities & Ownership',
    confirmedOnly.filter((f) => f.category === 'responsibility'),
  );

  const summary = deliverables.isConfirmed
    ? `Confirmed deliverables: ${deliverables.quotes.join(', ')}.`
    : TO_BE_CONFIRMED;

  const unclearCount = findings.filter((f) => f.label === 'unclear').length;
  const missingCount = findings.filter((f) => f.label === 'missing').length;
  const settledCount = confirmedOnly.length;
  const openItemsCount = unclearCount + missingCount;

  return {
    summary,
    deliverables,
    features,
    constraints,
    dates,
    responsibilities,
    openItemsCount,
    settledCount,
    totalPoints: settledCount + openItemsCount,
  };
}

/**
 * Generates the Checklist strictly from Confirmed deliverables/features, plus a
 * clearly separated "Needs client answer" group derived from Unclear/Missing items.
 */
export function buildChecklist(findings: readonly Finding[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  for (const f of findings) {
    if (f.label === 'confirmed' && (f.category === 'deliverable' || f.category === 'feature')) {
      if (!f.quote) continue;
      items.push({
        id: `chk:${f.id}`,
        text: f.quote,
        checked: false,
        group: 'confirmed',
        category: f.category,
        findingId: f.id,
        quote: f.quote,
      });
    }
  }

  const openItems = findings
    .filter((f) => f.label === 'unclear' || f.label === 'missing')
    .sort((a, b) => (a.priority ?? 2) - (b.priority ?? 2));

  for (const f of openItems) {
    const labelText =
      f.label === 'unclear' && f.quote
        ? `Clarify "${f.quote}" — ${f.reason}`
        : `Confirm ${f.reason}`;
    items.push({
      id: `chk:open:${f.id}`,
      text: labelText,
      checked: false,
      group: 'needs-answer',
      category: f.category,
      findingId: f.id,
      quote: f.quote,
    });
  }

  return items;
}
