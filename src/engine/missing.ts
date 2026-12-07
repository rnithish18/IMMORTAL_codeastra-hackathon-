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
const NON_SUPPORT_CUES_RE = /\b(?:maintenance|post[- ]?launch|retainer|ongoing updates|monthly updates|bug fixes)\b/i;
const FEATURE_SUPPORT_PREFIX_RE = /\b(?:multi[- ]?language|language|languages|browser|browsers|device|devices|mobile|desktop|tablet|rtl|ltr|api|payment|payments|upi|stripe|razorpay|chat|whatsapp|email|sms|file|files|image|images|video|videos|audio|pdf|csv|export|import|dark[- ]?mode|offline|pwa|seo|unicode|emoji|accessibility|screen[- ]?reader|voice|hindi|tamil|english|regional|format|webhook|webhooks)\s+$/i;

function countExplicitPageNames(text: string): number {
  const names = new Set<string>();
  PAGE_NAMES_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = PAGE_NAMES_RE.exec(text)) !== null) {
    const word = m[0].toLowerCase();
    const after = text.slice(m.index + m[0].length);
    if (word === 'portfolio' && /^\s+(?:web\s*site|website|site|app|project|work)\b/i.test(after)) {
      continue;
    }
    if (
      (word === 'contact' || word === 'contact us') &&
      /^\s+(?:form|button|widget|modal|popup|info|details|number|email|link|section)\b/i.test(after)
    ) {
      continue;
    }
    if (word === 'menu' && /^\s+(?:bar|item|items|icon|button|dropdown)\b/i.test(after)) {
      continue;
    }
    names.add(word);
  }
  return names.size;
}

function hasPostLaunchSupportCue(text: string): boolean {
  if (NON_SUPPORT_CUES_RE.test(text)) {
    return true;
  }
  const supportRe = /\bsupport\b/gi;
  let m: RegExpExecArray | null;
  while ((m = supportRe.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 32), m.index);
    if (!FEATURE_SUPPORT_PREFIX_RE.test(before)) {
      return true;
    }
  }
  return false;
}
const PAYMENT_RE = /\b(?:advance|milestone|milestones|invoice|invoicing|installment|instalment|payment terms|50%\s*(?:upfront|advance))\b/i;

function getTemplate(id: string): DecisionTemplate {
  const found = DECISIONS.find((d) => d.id === id);
  if (!found) {
    throw new Error(`Missing decision template: ${id}`);
  }
  return found;
}

const SEARCHED_CUES_BY_ID: Record<string, string[]> = {
  'decision:pages': ['explicit page/screen count (e.g. "5 pages")', '2+ named sections (Home, About, Menu, Pricing, etc.)', '"landing page"'],
  'decision:features': ['action cues ("users can...", "need login")', 'explicit feature nouns (booking, payment, search, cart, admin)'],
  'decision:content-owner': ['ownership statement for photos/images/media', 'ownership statement for text/copy/write-up', 'logo/branding owner'],
  'decision:text-owner': ['ownership statement for text, copy, or page wording'],
  'decision:photos-owner': ['ownership statement for photos, images, or visual media'],
  'decision:deadline': ['explicit calendar date (e.g. "15 Dec", "2026-12-20")', 'bounded window (e.g. "within 2 weeks")'],
  'decision:budget': ['confirmed currency figure (e.g. "₹15,000", "$2k") without approx prefix'],
  'decision:done': ['"done when", "acceptance criteria", "ready to launch", "definition of done"'],
  'decision:revisions': ['revision or iteration count (e.g. "2 rounds of revisions")'],
  'decision:hosting': ['"hosting", "domain", "deploy", "server", provider name (Vercel, AWS, etc.)'],
  'decision:approver': ['"approve", "sign-off", "final say", "decision-maker"'],
  'decision:audience': ['audience phrase (e.g. "for students", "target audience", "B2B")'],
  'decision:platform': ['device/platform constraint ("mobile-first", "iOS", "Android", "Shopify", "WordPress")'],
  'decision:references': ['"Figma", "Dribbble", "brand guide", "like <site>", "reference link"'],
  'decision:support': ['"maintenance", "post-launch", "retainer", "ongoing updates", "bug fixes"'],
  'decision:payment': ['"advance", "milestone", "invoice", "payment terms", "50% upfront"'],
};

function makeMissingFinding(
  template: DecisionTemplate,
  overrides?: Partial<{ id: string; topic: string; title: string; reason: string }>,
): Finding {
  const id = overrides?.id ?? template.id;
  const title = overrides?.title ?? template.title;
  return {
    id,
    label: 'missing',
    category: 'decision',
    topic: overrides?.topic ?? template.topic,
    reason: `${title}: ${overrides?.reason ?? template.reason}`,
    source: 'rule',
    detectorId: 'missing-decisions',
    ruleId: id,
    matchedBy: 'absent evidence check',
    searchedCues: SEARCHED_CUES_BY_ID[id] ?? ['explicit confirmation in client text'],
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
  const explicitPageCount = countExplicitPageNames(text);
  const isSingleLandingPage = confirmed.some(
    (f) => f.category === 'deliverable' && /\blanding page\b/i.test(f.quote ?? ''),
  );
  if (!hasConfirmedPages && explicitPageCount < 2 && !isSingleLandingPage) {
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
  if (!hasPostLaunchSupportCue(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:support')));
  }

  // 14. Payment terms / milestones (Priority 3)
  const hasConfirmedPayment = confirmed.some((f) => f.topic === 'payment');
  if (!hasConfirmedPayment && !PAYMENT_RE.test(text)) {
    missing.push(makeMissingFinding(getTemplate('decision:payment')));
  }

  return missing;
}
