import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, overlapsAny, type SpanLike } from './shared';

const MONTHS =
  'jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december';

const ISO_DATE_RE = /\b(?:(?:by|before|on|until|till)\s+)?\d{4}-\d{2}-\d{2}\b/gi;
const SLASH_DATE_RE = /\b(?:(?:by|before|on|until|till)\s+)?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/gi;
const DAY_MONTH_RE = new RegExp(`\\b(?:(?:by|before|on|until|till)\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})(?:,?\\s+\\d{2,4})?\\b`, 'gi');
const MONTH_DAY_RE = new RegExp(`\\b(?:(?:by|before|on|until|till)\\s+)?(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{2,4})?\\b`, 'gi');

const RELATIVE_BOUNDED_RES = [
  /\b(?:by|before|on|until|till)\s+(?:this\s+|next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|eod|end of (?:the\s+|this\s+)?(?:day|week|month|year)|diwali|christmas|new year|pongal|eid|holi)\b/gi,
  /\b(?:in|within)\s+(?:a|an|\d+|one|two|three|four|five|six|seven|eight|ten)\s+(?:days?|weeks?|months?)\b/gi,
  /\b(?:end of (?:the|this|next)\s+(?:week|month|quarter|year)|this week|next week|this month|next month)\b/gi,
  /\bbefore\s+(?:the\s+)?(?:launch|event|opening|expo|conference)\b/gi,
];

const EXTERNAL_EVENT_PREFIX_RE = /\b(?:when|before|after|since|until)\s+[a-z][a-z\s]{1,28}\b(?:start|starts|started|begin|begins|commence|commences|open|opens|end|ends|finish|finishes)\s*$/i;

const URGENCY_RE = /\b(?:as soon as possible bro|asap bro|as soon as possible|as early as possible|at the earliest|right away|asap|urgent|urgently|immediately|quickly|soon|yesterday)\b/gi;

export function detectDates(
  norm: NormalizedInput,
  segments: CleanSegment[],
  approxRawSpans: readonly SpanLike[],
): Finding[] {
  const findings: Finding[] = [];
  const coveredRaw: SpanLike[] = [...approxRawSpans];

  const confirmedPatterns = [
    ISO_DATE_RE,
    SLASH_DATE_RE,
    DAY_MONTH_RE,
    MONTH_DAY_RE,
    ...RELATIVE_BOUNDED_RES,
  ];

  for (const seg of segments) {
    for (const re of confirmedPatterns) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.cleanText)) !== null) {
        if (re === SLASH_DATE_RE && m[0] === '24/7') continue;
        // Skip bare relative windows ("next month", "this week") when attached to an external event verb ("before exams start next month")
        if (
          /^(?:this week|next week|this month|next month)$/i.test(m[0]) &&
          EXTERNAL_EVENT_PREFIX_RE.test(seg.cleanText.slice(0, m.index))
        ) {
          continue;
        }
        const cleanStart = seg.cleanStart + m.index;
        const cleanEnd = cleanStart + m[0].length;

        const isAbsolute =
          re === ISO_DATE_RE || re === SLASH_DATE_RE || re === DAY_MONTH_RE || re === MONTH_DAY_RE;

        const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'confirmed',
          category: 'date',
          topic: 'deadline',
          reason: isAbsolute
            ? 'Explicit calendar date stated verbatim.'
            : 'Explicit bounded timeframe stated verbatim.',
          detectorId: 'dates:confirmed',
          ruleId: isAbsolute ? 'dates.explicit-calendar' : 'dates.bounded-window',
          matchedBy: isAbsolute ? 'calendar date pattern' : 'bounded timeframe pattern',
        });
        if (f && f.start !== undefined && f.end !== undefined) {
          if (overlapsAny(f.start, f.end, coveredRaw)) continue;
          findings.push(f);
          coveredRaw.push({ start: f.start, end: f.end });
        }
      }
    }

    URGENCY_RE.lastIndex = 0;
    let um: RegExpExecArray | null;
    while ((um = URGENCY_RE.exec(seg.cleanText)) !== null) {
      const cleanStart = seg.cleanStart + um.index;
      const cleanEnd = cleanStart + um[0].length;

      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'unclear',
        category: 'date',
        topic: 'deadline',
        reason: `Urgency expressed ("${um[0]}") with no concrete target date or window.`,
        detectorId: 'dates:urgency',
        ruleId: 'dates.urgency-word',
        matchedBy: `urgency cue: "${um[0]}"`,
        priority: 1,
      });
      if (f && f.start !== undefined && f.end !== undefined) {
        if (overlapsAny(f.start, f.end, coveredRaw)) continue;
        findings.push(f);
        coveredRaw.push({ start: f.start, end: f.end });
      }
    }
  }

  return findings;
}
