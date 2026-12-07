import { dedupeFindings } from './analyze';
import { buildBrief, buildChecklist } from './brief';
import { detectMissingDecisions } from './missing';
import { normalizeInput } from './normalize';
import { buildQuestions } from './questions';
import type { Analysis, Category, Finding } from './types';

export type UserOverride =
  | {
      kind: 'add';
      id: string;
      start: number;
      end: number;
      quote: string;
      label: 'confirmed' | 'unclear';
      category: Category;
      topic: string;
    }
  | {
      kind: 'demote';
      id: string;
      targetFindingId: string;
    }
  | {
      kind: 'dismiss';
      id: string;
      targetFindingId: string;
    };

export interface ApplyOverridesResult {
  analysis: Analysis;
  activeOverrides: UserOverride[];
  droppedCount: number;
}

/**
 * Applies human-in-the-loop overrides deterministically on top of a rule-engine Analysis,
 * enforcing the six BriefReady invariants (exact slice quotes, Confirmed-only brief/checklist,
 * overlap/nesting deduplication) and dropping any override whose offset+quote no longer match.
 */
export function applyUserOverrides(
  baseAnalysis: Analysis,
  overrides: readonly UserOverride[],
): ApplyOverridesResult {
  if (overrides.length === 0) {
    return { analysis: baseAnalysis, activeOverrides: [], droppedCount: 0 };
  }

  const baseById = new Map(baseAnalysis.findings.map((f) => [f.id, f]));
  const activeOverrides: UserOverride[] = [];
  let droppedCount = 0;

  for (const ov of overrides) {
    if (ov.kind === 'add') {
      const validBounds =
        ov.start >= 0 &&
        ov.end > ov.start &&
        ov.end <= baseAnalysis.analyzedLength &&
        baseAnalysis.input.slice(ov.start, ov.end) === ov.quote;
      if (validBounds) {
        activeOverrides.push(ov);
      } else {
        droppedCount += 1;
      }
    } else if (baseById.has(ov.targetFindingId)) {
      activeOverrides.push(ov);
    } else {
      droppedCount += 1;
    }
  }

  if (activeOverrides.length === 0) {
    return { analysis: baseAnalysis, activeOverrides: [], droppedCount };
  }

  const dismissedIds = new Set(
    activeOverrides
      .filter((o): o is Extract<UserOverride, { kind: 'dismiss' }> => o.kind === 'dismiss')
      .map((o) => o.targetFindingId),
  );
  const demotedIds = new Set(
    activeOverrides
      .filter((o): o is Extract<UserOverride, { kind: 'demote' }> => o.kind === 'demote')
      .map((o) => o.targetFindingId),
  );
  const additions = activeOverrides.filter(
    (o): o is Extract<UserOverride, { kind: 'add' }> => o.kind === 'add',
  );

  const modifiedBaseSpanned: Finding[] = [];
  for (const f of baseAnalysis.findings) {
    if (f.label === 'missing') continue;
    if (dismissedIds.has(f.id)) continue;

    // If a user explicitly added an overlapping span with a different label, let user's choice replace it
    const shadowedByUser = additions.some(
      (a) =>
        f.start !== undefined &&
        f.end !== undefined &&
        a.start < f.end &&
        a.end > f.start &&
        a.category === f.category,
    );
    if (shadowedByUser) continue;

    if (demotedIds.has(f.id) && f.label === 'confirmed') {
      modifiedBaseSpanned.push({
        ...f,
        label: 'unclear',
        source: 'user',
        ruleId: 'user.demoted',
        matchedBy: 'demoted to Unclear by you',
        reason: 'Demoted to Unclear by you — needs client confirmation.',
        priority: 1,
      });
    } else {
      modifiedBaseSpanned.push(f);
    }
  }

  const userFindings: Finding[] = additions.map((a) => ({
    id: a.id,
    label: a.label,
    category: a.category,
    topic: a.topic,
    quote: baseAnalysis.input.slice(a.start, a.end),
    start: a.start,
    end: a.end,
    reason:
      a.label === 'confirmed'
        ? `Confirmed requirement marked by you (${a.topic}).`
        : `Marked as Unclear by you (${a.topic}) — needs clarification.`,
    source: 'user',
    detectorId: 'user-override',
    ruleId: a.label === 'confirmed' ? 'user.mark-confirmed' : 'user.mark-unclear',
    matchedBy: 'selected manually by you',
    priority: a.label === 'unclear' ? 1 : undefined,
  }));

  const spanned = dedupeFindings(baseAnalysis.input, [
    ...userFindings,
    ...modifiedBaseSpanned,
  ]);

  const { normalized } = normalizeInput(baseAnalysis.input);
  const missing = detectMissingDecisions(normalized, spanned)
    .filter((m) => !dismissedIds.has(m.id))
    .sort((a, b) => (a.priority ?? 2) - (b.priority ?? 2));

  const findings = [...spanned, ...missing];
  const confirmedCount = findings.filter((f) => f.label === 'confirmed').length;
  const unclearCount = findings.filter((f) => f.label === 'unclear').length;

  return {
    analysis: {
      ...baseAnalysis,
      findings,
      counts: {
        confirmed: confirmedCount,
        unclear: unclearCount,
        missing: missing.length,
        total: findings.length,
      },
      brief: buildBrief(findings),
      checklist: buildChecklist(findings),
      questions: buildQuestions(findings),
    },
    activeOverrides,
    droppedCount,
  };
}
