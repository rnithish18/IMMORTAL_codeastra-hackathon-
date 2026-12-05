import type { CleanSegment } from '../sentences';
import type { Category, Finding, NormalizedInput } from '../types';
import { createFindingFromClean, overlapsAny, type SpanLike } from './shared';

const APPROX_PREFIX_RE = /\b(around|approx\.?|approximately|roughly|about|nearly|almost|close to|up to|upto|maybe|say)\s+(?:(?:₹|rs\.?|inr|\$|usd|eur|€|gbp|£)\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|lakh|lakhs|cr|crore|crores|rupees|dollars|pages?|screens?|sections?|weeks?|days?|months?|hours?|users?|languages?|revisions?))?(?:\s*-?\s*ish)?/gi;

const TILDE_RE = /~\s*(?:(?:₹|rs\.?|inr|\$|usd|eur|€|gbp|£)\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|lakh|lakhs|cr|crore|crores|pages?|screens?|weeks?|days?|months?|hours?))?/gi;

const RANGE_RE = /\b\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs)?\s*(?:-|\u2013|to)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs|pages?|screens?|weeks?|days?|months?)\b/gi;

const ISH_RE = /\b\d[\d,]*(?:\.\d+)?\s*(?:k|m|lakh|lakhs|pages?|weeks?|days?|months?)?\s*-?\s*ish\b/gi;

function classifyApprox(quote: string, segmentContext: string): {
  category: Category;
  topic: string;
  reason: string;
  priority: 1 | 2 | 3;
} {
  const lower = quote.toLowerCase();
  const ctx = segmentContext.toLowerCase();

  if (/(?:day|days|week|weeks|month|months|hour|hours)/i.test(lower)) {
    return {
      category: 'date',
      topic: 'deadline',
      reason: 'Approximate timeframe given instead of a firm deadline.',
      priority: 1,
    };
  }

  if (/(?:page|pages|screen|screens|section|sections)/i.test(lower)) {
    return {
      category: 'constraint',
      topic: 'pages',
      reason: 'Approximate page or screen count instead of a firm scope.',
      priority: 1,
    };
  }

  if (/(?:language|languages)/i.test(lower)) {
    return {
      category: 'constraint',
      topic: 'languages',
      reason: 'Approximate number of languages stated.',
      priority: 2,
    };
  }

  if (/(?:revision|revisions)/i.test(lower)) {
    return {
      category: 'constraint',
      topic: 'revisions',
      reason: 'Approximate revision count instead of a fixed allowance.',
      priority: 2,
    };
  }

  const hasCurrency = /(?:₹|rs\.?|inr|\$|usd|eur|€|gbp|£|rupees|dollars)/i.test(lower);
  const hasMoneyUnit = /(?:k|m|lakh|lakhs|cr|crore|crores)\b/i.test(lower) || /\b(?:budget|cost|price|quote|spend|pay|fee)\b/i.test(ctx);

  if (hasCurrency || hasMoneyUnit) {
    return {
      category: 'constraint',
      topic: 'budget',
      reason: hasCurrency
        ? 'Budget is stated as an approximate amount rather than a fixed figure.'
        : 'Budget is approximate and the currency is unstated.',
      priority: 1,
    };
  }

  return {
    category: 'constraint',
    topic: 'approximation',
    reason: 'Number or range is approximate rather than confirmed.',
    priority: 2,
  };
}

export interface ApproximationResult {
  findings: Finding[];
  spans: SpanLike[];
}

export function detectApproximations(
  norm: NormalizedInput,
  segments: CleanSegment[],
): ApproximationResult {
  const findings: Finding[] = [];
  const spans: SpanLike[] = [];

  const patterns = [TILDE_RE, APPROX_PREFIX_RE, RANGE_RE, ISH_RE];

  for (const seg of segments) {
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(seg.cleanText)) !== null) {
        const cleanStart = seg.cleanStart + match.index;
        const cleanEnd = cleanStart + match[0].length;

        // Skip date ranges that look like ISO dates (2026-12-15) or DD-MM
        if (pattern === RANGE_RE && /^\d{4}-\d{2}/.test(match[0])) {
          continue;
        }
        if (pattern === RANGE_RE && /^\d{1,2}-\d{1,2}$/.test(match[0])) {
          continue;
        }

        if (overlapsAny(cleanStart, cleanEnd, spans)) {
          continue;
        }

        const meta = classifyApprox(match[0], seg.cleanText);
        const finding = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'unclear',
          category: meta.category,
          topic: meta.topic,
          reason: meta.reason,
          detectorId: 'approximations',
          priority: meta.priority,
        });

        if (finding) {
          findings.push(finding);
          spans.push({ start: cleanStart, end: cleanEnd });
        }
      }
    }
  }

  return { findings, spans };
}
