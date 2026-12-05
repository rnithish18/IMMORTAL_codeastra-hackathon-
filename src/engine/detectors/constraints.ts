import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, overlapsAny, type SpanLike } from './shared';

// Explicit currency before number (symbols don't require \b; alphabetic codes do)
const CURRENCY_PREFIX_RE = /(?:[₹$€£]|\b(?:rs\.?|inr|usd|eur|gbp)\b)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|lakh|lakhs|cr|crore|crores))?\b/gi;
// Explicit currency after number
const CURRENCY_SUFFIX_RE = /\b\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|lakh|lakhs|cr|crore|crores))?\s*(?:[₹$€£]|\b(?:rs\.?|inr|rupees|dollars|usd|eur|gbp)\b)/gi;
// Budget phrase without explicit currency (e.g. "Budget is 15k", "cost 20000", "2 lakh")
const UNCURRENIED_BUDGET_RE = /\b(?:(?:budget|cost|price|spend|quote|fee)\s*(?:is|of|:|=)?\s*)(\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs|cr|crore|crores)?)\b/gi;
const LAKH_OR_K_STANDALONE_RE = /\b\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|cr|crore|crores)\b/gi;

// Tech / platform constraints
const PLATFORM_RE = /\b(?:(?:in|on|using|with|via|built with|built on)\s+)?(wordpress|shopify|woocommerce|webflow|wix|squarespace|react native|next\.js|nextjs|react|vue\.js|vuejs|vue|angular|svelte|flutter|swift|kotlin|laravel|django|node\.js|nodejs|firebase|supabase|postgresql|postgres|mongodb|android only|ios only|android and ios|ios and android|android|ios|desktop only|mobile first|mobile-first|pwa|tailwind(?:\s+css)?)\b/gi;

// Quantities
const QUANTITY_RE = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)\s+(pages?|screens?|sections?|languages?|products?|items?|categories|roles?|revisions?|rounds(?:\s+of\s+changes)?)\b/gi;
const HYPHEN_QTY_RE = /\b(one-page|single-page|multi-page|multipage|5-page|\d+-page|\d+-screen)\b/gi;

// Exclusions
const EXCLUSION_RE = /\b(?:no|without|exclude|excluding|don't need|do not need|skip)\s+(?:any\s+)?(login|auth|authentication|signup|sign-up|ads|advertisements|payments?|checkout|blog|admin(?:\s+panel)?|backend|database|e-?commerce|cms|seo|chat|hosting|domain)\b/gi;

const WORD_OR_NUM_SKIP = /\b(?:this|that|only|extra|more|new)\b/i;

export function detectConstraints(
  norm: NormalizedInput,
  segments: CleanSegment[],
  approxSpans: readonly SpanLike[],
): Finding[] {
  const findings: Finding[] = [];
  const covered: SpanLike[] = [...approxSpans];

  for (const seg of segments) {
    // 1a. Explicit currency budgets -> Confirmed
    for (const re of [CURRENCY_PREFIX_RE, CURRENCY_SUFFIX_RE]) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.cleanText)) !== null) {
        const cleanStart = seg.cleanStart + m.index;
        const cleanEnd = cleanStart + m[0].length;
        if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

        const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'confirmed',
          category: 'constraint',
          topic: 'budget',
          reason: 'Explicit budget with stated currency.',
          detectorId: 'constraints:budget',
        });
        if (f) {
          findings.push(f);
          covered.push({ start: cleanStart, end: cleanEnd });
        }
      }
    }

    // 1b. Budget without explicit currency -> Unclear
    UNCURRENIED_BUDGET_RE.lastIndex = 0;
    let ubm: RegExpExecArray | null;
    while ((ubm = UNCURRENIED_BUDGET_RE.exec(seg.cleanText)) !== null) {
      const amount = ubm[1] ?? ubm[0];
      const offsetInMatch = ubm[0].indexOf(amount);
      const cleanStart = seg.cleanStart + ubm.index + (offsetInMatch >= 0 ? offsetInMatch : 0);
      const cleanEnd = cleanStart + amount.length;
      if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'unclear',
        category: 'constraint',
        topic: 'budget',
        reason: 'Budget amount stated without an explicit currency (e.g. INR vs USD).',
        detectorId: 'constraints:budget-currency',
        priority: 1,
      });
      if (f) {
        findings.push(f);
        covered.push({ start: cleanStart, end: cleanEnd });
      }
    }

    LAKH_OR_K_STANDALONE_RE.lastIndex = 0;
    let lk: RegExpExecArray | null;
    while ((lk = LAKH_OR_K_STANDALONE_RE.exec(seg.cleanText)) !== null) {
      const cleanStart = seg.cleanStart + lk.index;
      const cleanEnd = cleanStart + lk[0].length;
      if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'unclear',
        category: 'constraint',
        topic: 'budget',
        reason: 'Amount stated without an explicit currency or firm budget confirmation.',
        detectorId: 'constraints:budget-currency',
        priority: 1,
      });
      if (f) {
        findings.push(f);
        covered.push({ start: cleanStart, end: cleanEnd });
      }
    }

    // 2. Tech / platform constraints -> Confirmed
    PLATFORM_RE.lastIndex = 0;
    let pm: RegExpExecArray | null;
    while ((pm = PLATFORM_RE.exec(seg.cleanText)) !== null) {
      const cleanStart = seg.cleanStart + pm.index;
      const cleanEnd = cleanStart + pm[0].length;
      if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'confirmed',
        category: 'constraint',
        topic: 'platform',
        reason: `Explicit platform or technology preference ("${pm[1] ?? pm[0]}").`,
        detectorId: 'constraints:platform',
      });
      if (f) {
        findings.push(f);
        covered.push({ start: cleanStart, end: cleanEnd });
      }
    }

    // 3. Explicit quantities -> Confirmed
    for (const re of [QUANTITY_RE, HYPHEN_QTY_RE]) {
      re.lastIndex = 0;
      let qm: RegExpExecArray | null;
      while ((qm = re.exec(seg.cleanText)) !== null) {
        if (WORD_OR_NUM_SKIP.test(qm[0])) continue;
        const cleanStart = seg.cleanStart + qm.index;
        const cleanEnd = cleanStart + qm[0].length;
        if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

        const lower = qm[0].toLowerCase();
        let topic = 'quantity';
        if (/(?:page|screen|section)/.test(lower)) topic = 'pages';
        else if (/language/.test(lower)) topic = 'languages';
        else if (/(?:revision|round)/.test(lower)) topic = 'revisions';

        const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'confirmed',
          category: 'constraint',
          topic,
          reason: `Explicit quantity constraint ("${qm[0]}").`,
          detectorId: 'constraints:quantity',
        });
        if (f) {
          findings.push(f);
          covered.push({ start: cleanStart, end: cleanEnd });
        }
      }
    }

    // 4. Exclusions -> Confirmed
    EXCLUSION_RE.lastIndex = 0;
    let em: RegExpExecArray | null;
    while ((em = EXCLUSION_RE.exec(seg.cleanText)) !== null) {
      const cleanStart = seg.cleanStart + em.index;
      const cleanEnd = cleanStart + em[0].length;
      if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'confirmed',
        category: 'constraint',
        topic: 'exclusions',
        reason: `Explicit exclusion stated ("${em[0]}").`,
        detectorId: 'constraints:exclusion',
      });
      if (f) {
        findings.push(f);
        covered.push({ start: cleanStart, end: cleanEnd });
      }
    }
  }

  return findings;
}
