import type { Finding, Label } from './types';

export interface FindingExplanation {
  detectorName: string;
  ruleId: string;
  matchedBy: string;
  quote: string | null;
  offsets: string | null;
  label: Label;
  reason: string;
  whatWouldConfirm: string | null;
  searchedCues: readonly string[];
}

const DETECTOR_NAMES: Record<string, string> = {
  deliverables: 'Deliverable detector',
  features: 'Feature & capability detector',
  approximations: 'Approximation & hedging detector',
  constraints: 'Constraint & exclusion detector',
  'dates:confirmed': 'Date & timeframe detector',
  'dates:urgency': 'Urgency cue detector',
  'responsibilities:question': 'Responsibility question detector',
  'responsibilities:declarative': 'Responsibility ownership detector',
  vague: 'Vague-word lexicon',
  'vague:jaise': 'Hinglish comparison detector',
  'vague:custom': 'Your custom dictionary',
  'missing-decisions': 'Missing-decision checker',
  'user-override': 'Manual correction by you',
};

function deriveMatchedBy(finding: Finding): string {
  if (finding.matchedBy) return finding.matchedBy;
  if (finding.source === 'user') return 'selected manually by you';
  if (finding.detectorId === 'approximations') return 'approximate modifier / range pattern';
  if (finding.detectorId === 'deliverables') return 'deliverable verb + noun pattern';
  if (finding.detectorId === 'features') return 'feature cue or capability noun';
  if (finding.detectorId === 'constraints') return 'numeric unit / currency / exclusion rule';
  if (finding.detectorId.startsWith('responsibilities')) return 'ownership / responsibility clause';
  return finding.detectorId;
}

function deriveWhatWouldConfirm(finding: Finding): string | null {
  if (finding.label !== 'unclear') return null;

  if (finding.category === 'date' || finding.topic === 'deadline') {
    return 'A specific calendar date (e.g. "before 20 Dec") or a bounded window (e.g. "within 2 weeks").';
  }
  if (finding.topic === 'budget') {
    return 'An exact figure and currency stated without "around", "approx", or range qualifiers.';
  }
  if (finding.topic === 'pages' || finding.topic === 'revisions' || finding.topic === 'languages') {
    return 'A fixed count or named list instead of an approximate range or hedge.';
  }
  if (finding.category === 'responsibility') {
    return 'Written confirmation of who owns this item (client vs. you) and whether it is in scope.';
  }
  if (finding.category === 'vague-term') {
    return 'Concrete criteria, measurable numbers, or named reference examples replacing this phrase.';
  }
  return 'Explicit written confirmation with specific boundaries or numbers.';
}

/**
 * Produces a deterministic, plain-text explanation of how the rule engine
 * classified a finding, including offsets, rule metadata, and confirmation criteria.
 */
export function explainFinding(finding: Finding): FindingExplanation {
  const detectorName =
    finding.source === 'user'
      ? 'Manual correction by you'
      : (DETECTOR_NAMES[finding.detectorId] ?? `Rule detector (${finding.detectorId})`);

  const offsets =
    finding.start !== undefined && finding.end !== undefined
      ? `chars ${finding.start}–${finding.end}`
      : null;

  return {
    detectorName,
    ruleId: finding.ruleId ?? finding.detectorId,
    matchedBy: deriveMatchedBy(finding),
    quote: finding.quote ?? null,
    offsets,
    label: finding.label,
    reason: finding.reason,
    whatWouldConfirm: deriveWhatWouldConfirm(finding),
    searchedCues: finding.searchedCues ?? [],
  };
}
