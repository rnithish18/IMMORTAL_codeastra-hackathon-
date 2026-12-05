import decisionsLexicon from './lexicons/decisions.json';
import type { Finding, NormalizedInput } from './types';

interface DecisionTemplate {
  id: string;
  topic: string;
  title: string;
  priority: 1 | 2 | 3;
  reason: string;
  question: string;
}

const DECISIONS = decisionsLexicon as DecisionTemplate[];

const PAGE_NAMES_RE = /\b(?:home|about(?:\s+us)?|contact(?:\s+us)?|pricing|menu|services|products|faq|checkout|cart|privacy|terms|portfolio)\b/gi;
const DONE_CRITERIA_RE = /\b(?:done when|acceptance(?:\s+criteria)?|accept(?:ed)?\s+when|approved when|ready (?:for|to) launch|launch criteria|definition of done|go[- ]?live criteria)\b/i;
const REVISION_RE = /\b(?:revisions?|rounds?\s+of\s+(?:changes|edits|feedback)|iterations?)\b/i;
const HOSTING_RE = /\b(?:host(?:ing)?|domain|deploy(?:ment)?|server|godaddy|namecheap|cloudflare|vercel|netlify|aws|cpanel|dns)\b/i;
const APPROVER_RE = /\b(?:approv(?:e|al)|sign[- ]?off|final say|decision[- ]?maker)\b/i;
const AUDIENCE_RE = /\b(?:for\s+(?:students|customers|clients|patients|kids|children|parents|teams|businesses|b2b|b2c|shoppers|buyers|members|employees|doctors|teachers|tourists|locals|beginners|startups|diners|guests)|target\s+audience|audience\s+is|users\s+are)\b/i;
const DESIGN_REF_RE = /\b(?:figma|dribbble|behance|brand\s+(?:guide|kit|colors|colours|guidelines)|color\s+palette|colour\s+palette|like\s+https?:\/\/|like\s+[a-z0-9-]+\.[a-z]{2,}|like\s+[a-z]+\s*(?:website|site|app)|something like\s+[a-z0-9.-]+|similar to\s+[a-z0-9.-]+|reference\s+(?:site|link|url)|inspiration)\b/i;
const SUPPORT_RE = /\b(?:maintenance|post[- ]?launch|support|retainer|ongoing updates|monthly updates|bug fixes)\b/i;
const PAYMENT_RE = /\b(?:advance|milestone|milestones|invoice|invoicing|installment|instalment|payment terms|50%\s*(?:upfront|advance))\b/i;

function getTemplate(id: string): DecisionTemplate {
  const found = DECISIONS.find((d) => d.id === id);
  if (!found) {
    throw new Error(`Missing decision template: ${id}`);
  }
  return found;
}

function makeMissingFinding(
  template: DecisionTemplate,
  overrides?: Partial<{ id: string; topic: string; title: string; reason: string }>,
): Finding {
  const title = overrides?.title ?? template.title;
  return {
    id: overrides?.id ?? template.id,
    label: 'missing',
    category: 'decision',
    topic: overrides?.topic ?? template.topic,
    reason: `${title}: ${overrides?.reason ?? template.reason}`,
    source: 'rule',
    detectorId: 'missing-decisions',
    priority: template.priority,
  };
}

export function detectMissingDecisions(
  norm: NormalizedInput,
  spannedFindings: readonly Finding[],
): Finding[] {
  const text = norm.clean;
  if (!text.trim()) {
    return [];
  }

  const confirmed = spannedFindings.filter((f) => f.label === 'confirmed');
  const missing: Finding[] = [];

  // 1. Scope: number of pages or screens (Priority 1)
  const hasConfirmedPages = confirmed.some(
    (f) => f.category === 'constraint' && f.topic === 'pages',
  );
  const pageNameMatches = new Set(
    [...text.matchAll(PAGE_NAMES_RE)].map((m) => m[0].toLowerCase()),
  );
  const isSingleLandingPage = confirmed.some(
    (f) => f.category === 'deliverable' && /\blanding page\b/i.test(f.quote ?? ''),
  );
  if (!hasConfirmedPages && pageNameMatches.size < 2 && !isSingleLandingPage) {
    missing.push(makeMissingFinding(getTemplate('decision:pages')));
  }

  // 2. Core features / user actions (Priority 1)
  const hasFeature = confirmed.some((f) => f.category === 'feature');
  if (!hasFeature) {
    missing.push(makeMissingFinding(getTemplate('decision:features')));
  }

  // 3. Content owner (text, images, logo) — tracks photos vs text granularity (Priority 1)
  const confirmedContentAspects = new Set<string>();
  for (const f of confirmed) {
    if (f.topic === 'content owner' && f.aspect) {
      for (const a of f.aspect.split(',')) {
        confirmedContentAspects.add(a.trim());
      }
    }
  }
  const contentTemplate = getTemplate('decision:content-owner');
  if (confirmedContentAspects.size === 0) {
    missing.push(makeMissingFinding(contentTemplate));
  } else {
    const hasPhotos = confirmedContentAspects.has('photos');
    const hasText = confirmedContentAspects.has('text');
    if (hasPhotos && !hasText) {
      missing.push(
        makeMissingFinding(contentTemplate, {
          id: 'decision:text-owner',
          topic: 'text owner',
          title: 'Content owner: text / copy',
          reason: 'Photos were assigned, but who writes or provides the page text/copy is unstated.',
        }),
      );
    } else if (hasText && !hasPhotos) {
      missing.push(
        makeMissingFinding(contentTemplate, {
          id: 'decision:photos-owner',
          topic: 'photos owner',
          title: 'Content owner: photos / images',
          reason: 'Text copy was assigned, but who provides photos or visual media is unstated.',
        }),
      );
    }
  }

  // 4. Deadline / delivery date (Priority 1)
  const hasConfirmedDate = confirmed.some((f) => f.category === 'date');
  if (!hasConfirmedDate) {
    missing.push(makeMissingFinding(getTemplate('decision:deadline')));
  }

  // 5. Budget (Priority 1)
  const hasConfirmedBudget = confirmed.some(
    (f) => f.category === 'constraint' && f.topic === 'budget',
  );
  if (!hasConfirmedBudget) {
    missing.push(makeMissingFinding(getTemplate('decision:budget')));
  }

  // 6. Definition of done / acceptance criteria (Priority 1)
  if (!DONE_CRITERIA_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:done')));
  }

  // 7. Number of revisions included (Priority 2)
  const hasConfirmedRevisions = confirmed.some(
    (f) => f.category === 'constraint' && f.topic === 'revisions',
  );
  if (!hasConfirmedRevisions && !REVISION_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:revisions')));
  }

  // 8. Hosting and domain (Priority 2)
  const hasConfirmedHosting = confirmed.some((f) => f.topic === 'hosting');
  if (!hasConfirmedHosting && !HOSTING_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:hosting')));
  }

  // 9. Who approves / decision-maker (Priority 2)
  const hasConfirmedApprover = confirmed.some((f) => f.topic === 'approver');
  if (!hasConfirmedApprover && !APPROVER_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:approver')));
  }

  // 10. Target audience / users (Priority 2)
  if (!AUDIENCE_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:audience')));
  }

  // 11. Platform / tech preferences (Priority 2)
  const hasConfirmedPlatform = confirmed.some(
    (f) => f.category === 'constraint' && f.topic === 'platform',
  );
  if (!hasConfirmedPlatform) {
    missing.push(makeMissingFinding(getTemplate('decision:platform')));
  }

  // 12. Design references / brand assets (Priority 3)
  const hasLogoOrBrand = confirmedContentAspects.has('logo');
  if (!hasLogoOrBrand && !DESIGN_REF_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:references')));
  }

  // 13. Post-launch support / maintenance (Priority 3)
  if (!SUPPORT_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:support')));
  }

  // 14. Payment terms / milestones (Priority 3)
  const hasConfirmedPayment = confirmed.some((f) => f.topic === 'payment');
  if (!hasConfirmedPayment && !PAYMENT_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:payment')));
  }

  return missing;
}
