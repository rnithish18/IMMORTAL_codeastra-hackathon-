import type {
  Finding,
  ReadinessArea,
  ReadinessReport,
  ReadinessTopicBreakdown,
} from './types';

function uniqueQuotes(list: readonly Finding[]): string[] {
  return [...new Set(list.map((f) => f.quote).filter((q): q is string => Boolean(q)))];
}

function makeTopic(
  topic: string,
  confirmedMatches: readonly Finding[],
  unclearMatches: readonly Finding[],
  suppressedByMissingAbsent = false,
  suppressedReason = 'Explicitly addressed in request.',
): ReadinessTopicBreakdown {
  if (confirmedMatches.length > 0) {
    return {
      topic,
      status: 'settled',
      evidenceQuotes: uniqueQuotes(confirmedMatches),
      reason: `Confirmed by ${confirmedMatches.length} explicit quote(s).`,
    };
  }
  if (suppressedByMissingAbsent) {
    return {
      topic,
      status: 'settled',
      evidenceQuotes: [],
      reason: suppressedReason,
    };
  }
  if (unclearMatches.length > 0) {
    return {
      topic,
      status: 'partly',
      evidenceQuotes: uniqueQuotes(unclearMatches),
      reason: 'Mentioned vaguely or approximately — needs client confirmation.',
    };
  }
  return {
    topic,
    status: 'open',
    evidenceQuotes: [],
    reason: 'Not settled in the client request.',
  };
}

function buildArea(id: string, label: string, topics: ReadinessTopicBreakdown[]): ReadinessArea {
  const settledCount = topics.filter((t) => t.status === 'settled').length;
  const partlyCount = topics.filter((t) => t.status === 'partly').length;
  const totalTopics = topics.length;
  const scoreRatio =
    totalTopics > 0 ? (settledCount + partlyCount * 0.5) / totalTopics : 0;

  const summaryText =
    partlyCount > 0
      ? `${settledCount} of ${totalTopics} settled (+${partlyCount} approx.)`
      : `${settledCount} of ${totalTopics} settled`;

  return {
    id,
    label,
    settledCount,
    partlyCount,
    totalTopics,
    scoreRatio,
    summaryText,
    topics,
  };
}

/**
 * Computes deterministic area Readiness purely from extracted findings.
 * Never uses risk labels, grades, or invented scores — only topic counts.
 */
export function buildReadinessReport(findings: readonly Finding[]): ReadinessReport {
  const confirmed = findings.filter((f) => f.label === 'confirmed');
  const unclear = findings.filter((f) => f.label === 'unclear');
  const missingIds = new Set(
    findings.filter((f) => f.label === 'missing').map((f) => f.id),
  );

  // 1. Scope: deliverable, features, pages/screens
  const deliverables = confirmed.filter((f) => f.category === 'deliverable');
  const features = confirmed.filter((f) => f.category === 'feature');
  const pagesConfirmed = confirmed.filter(
    (f) => f.category === 'constraint' && f.topic === 'pages',
  );
  const pagesUnclear = unclear.filter(
    (f) => f.topic === 'pages' || f.topic === 'quantity' || f.topic === 'scope-clarity',
  );

  const scopeArea = buildArea('scope', 'Scope', [
    makeTopic('Deliverable', deliverables, []),
    makeTopic('Features', features, unclear.filter((f) => f.category === 'feature')),
    makeTopic(
      'Pages / screens',
      pagesConfirmed,
      pagesUnclear,
      !missingIds.has('decision:pages') && confirmed.length > 0,
      'Page names or single-page deliverable stated.',
    ),
  ]);

  // 2. Timeline: deadline
  const timelineArea = buildArea('timeline', 'Timeline', [
    makeTopic(
      'Deadline',
      confirmed.filter((f) => f.category === 'date'),
      unclear.filter((f) => f.topic === 'deadline' || f.category === 'date'),
    ),
  ]);

  // 3. Budget: amount, currency
  const confirmedBudgets = confirmed.filter(
    (f) => f.category === 'constraint' && f.topic === 'budget',
  );
  const unclearBudgets = unclear.filter((f) => f.topic === 'budget');
  const unclearHasCurrency = unclearBudgets.some((f) =>
    /(?:₹|rs\.?|inr|\$|usd|eur|€|gbp|£)/i.test(f.quote ?? ''),
  );

  const budgetArea = buildArea('budget', 'Budget', [
    makeTopic('Budget amount', confirmedBudgets, unclearBudgets),
    makeTopic(
      'Explicit currency',
      confirmedBudgets,
      unclearHasCurrency ? unclearBudgets : [],
    ),
  ]);

  // 4. Content and responsibilities: text, images, logo, who provides
  const confirmedResp = confirmed.filter((f) => f.category === 'responsibility');
  const unclearResp = unclear.filter((f) => f.category === 'responsibility');

  const hasAspect = (aspectName: string) =>
    confirmedResp.filter((f) => (f.aspect ?? '').split(',').includes(aspectName));

  const contentArea = buildArea('content', 'Content & ownership', [
    makeTopic(
      'Text / copy',
      hasAspect('text'),
      unclearResp.filter((f) => (f.aspect ?? '').split(',').includes('text')),
    ),
    makeTopic('Images / photos', hasAspect('photos'), []),
    makeTopic(
      'Logo / brand assets',
      hasAspect('logo'),
      [],
      !missingIds.has('decision:references') && findings.length > 0,
      'Design references or brand assets provided.',
    ),
    makeTopic('Who provides assets', confirmedResp, unclearResp),
  ]);

  // 5. Approval and done: approver, definition of done, revisions
  const approvalArea = buildArea('approval', 'Approval & done', [
    makeTopic(
      'Approver',
      confirmed.filter((f) => f.topic === 'approver'),
      [],
      !missingIds.has('decision:approver') && findings.length > 0,
      'Approval cue detected in request.',
    ),
    makeTopic(
      'Definition of done',
      [],
      unclear.filter((f) => f.topic === 'done-criteria'),
      !missingIds.has('decision:done') && findings.length > 0,
      'Acceptance or launch criteria mentioned.',
    ),
    makeTopic(
      'Revisions',
      confirmed.filter((f) => f.topic === 'revisions'),
      unclear.filter((f) => f.topic === 'revisions'),
      !missingIds.has('decision:revisions') && findings.length > 0,
      'Revision rounds mentioned in request.',
    ),
  ]);

  // 6. Technical and hosting: platform, hosting/domain
  const techArea = buildArea('technical', 'Technical & hosting', [
    makeTopic(
      'Platform / stack',
      confirmed.filter((f) => f.category === 'constraint' && f.topic === 'platform'),
      unclear.filter((f) => f.topic === 'platform'),
    ),
    makeTopic(
      'Hosting & domain',
      confirmed.filter((f) => f.topic === 'hosting'),
      [],
      !missingIds.has('decision:hosting') && findings.length > 0,
      'Hosting or domain cue detected in request.',
    ),
  ]);

  const areas = [scopeArea, timelineArea, budgetArea, contentArea, approvalArea, techArea];

  return {
    areas,
    settledTopics: areas.reduce((acc, a) => acc + a.settledCount, 0),
    partlyTopics: areas.reduce((acc, a) => acc + a.partlyCount, 0),
    totalTopics: areas.reduce((acc, a) => acc + a.totalTopics, 0),
  };
}
