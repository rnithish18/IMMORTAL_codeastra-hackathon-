import featureDecisionsLexicon from './lexicons/feature-decisions.json';
import type { Category, Finding, RequirementCard } from './types';

interface FeatureDecisionEntry {
  cue: string;
  label: string;
  decisions: string[];
}

const FEATURE_DECISIONS = featureDecisionsLexicon as FeatureDecisionEntry[];

const CATEGORY_TITLES: Record<Category, string> = {
  deliverable: 'Deliverable',
  feature: 'Feature',
  constraint: 'Constraint',
  date: 'Timeline',
  responsibility: 'Responsibility',
  'vague-term': 'Clarification needed',
  decision: 'Missing decision',
};

function topicTitle(f: Finding): string {
  const base = CATEGORY_TITLES[f.category];
  if (f.topic && f.topic !== f.category && f.topic !== 'deliverable' && f.topic !== 'feature') {
    const formatted = f.topic.charAt(0).toUpperCase() + f.topic.slice(1);
    return `${base}: ${formatted}`;
  }
  return base;
}

function findSuggestedDecisions(quote: string | undefined): string[] {
  if (!quote) return [];
  const lower = quote.toLowerCase();
  const collected: string[] = [];

  for (const entry of FEATURE_DECISIONS) {
    if (lower.includes(entry.cue)) {
      for (const decision of entry.decisions) {
        if (!collected.includes(decision)) {
          collected.push(decision);
        }
      }
    }
  }

  return collected.slice(0, 4);
}

/**
 * Builds Requirement DNA cards from extracted findings.
 * Confirmed findings receive sequential REQ-XX IDs and verbatim quotes;
 * suggested common decisions are explicitly separated prompts, never facts.
 */
export function buildRequirementCards(findings: readonly Finding[]): RequirementCard[] {
  const confirmed = findings.filter((f) => f.label === 'confirmed');
  const unclear = findings.filter((f) => f.label === 'unclear');
  const missing = findings.filter((f) => f.label === 'missing');

  const cards: RequirementCard[] = [];

  confirmed.forEach((f, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    cards.push({
      id: `card:${f.id}`,
      reqCode: `REQ-${num}`,
      title: topicTitle(f),
      label: f.label,
      category: f.category,
      topic: f.topic,
      quote: f.quote,
      start: f.start,
      end: f.end,
      reason: f.reason,
      findingId: f.id,
      suggestedDecisions:
        f.category === 'feature' || f.category === 'deliverable'
          ? findSuggestedDecisions(f.quote)
          : [],
    });
  });

  unclear.forEach((f, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    cards.push({
      id: `card:${f.id}`,
      reqCode: `UNC-${num}`,
      title: topicTitle(f),
      label: f.label,
      category: f.category,
      topic: f.topic,
      quote: f.quote,
      start: f.start,
      end: f.end,
      reason: f.reason,
      findingId: f.id,
      suggestedDecisions: [],
    });
  });

  missing.forEach((f, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    cards.push({
      id: `card:${f.id}`,
      reqCode: `GAP-${num}`,
      title: topicTitle(f),
      label: f.label,
      category: f.category,
      topic: f.topic,
      reason: f.reason,
      findingId: f.id,
      suggestedDecisions: [],
    });
  });

  return cards;
}
