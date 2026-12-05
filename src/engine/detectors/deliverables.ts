import deliverablesLexicon from '../lexicons/deliverables.json';
import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, escapeRegex, overlapsAny, type SpanLike } from './shared';

const VERBS = [...deliverablesLexicon.verbs].sort((a, b) => b.length - a.length);
const NOUNS = [...deliverablesLexicon.nouns].sort((a, b) => b.length - a.length);
const NEGATIONS = deliverablesLexicon.negations;

const VERB_ALT = VERBS.map(escapeRegex).join('|');
const NOUN_ALT = NOUNS.map(escapeRegex).join('|');
const NEGATION_RE = new RegExp(`\\b(?:${NEGATIONS.map(escapeRegex).join('|')})\\b`, 'i');

// Cue verb + shortest modifier span (up to 4 words) + deliverable noun
const VERB_DELIVERABLE_RE = new RegExp(
  `\\b(${VERB_ALT})\\s+(?:(?:a|an|the|our|my|new|one|single|custom|[a-z0-9-]+)\\s+){0,4}?(${NOUN_ALT})\\b`,
  'gi',
);

// Coordinated additional deliverables right after a matched deliverable (e.g. "and a mobile app", ", logo")
const COORD_NOUN_RE = new RegExp(
  `^(?:\\s*,\\s*|\\s+and\\s+|\\s*&\\s*)(?:(?:a|an|the|our|my|new|custom|[a-z0-9-]+)\\s+){0,3}?(${NOUN_ALT})\\b`,
  'i',
);

// Standalone noun at start of segment/bullet (e.g. "Logo design", "Landing page for launch")
const STANDALONE_NOUN_RE = new RegExp(
  `^(?:(?:a|an|the|new|custom)\\s+)?(${NOUN_ALT})(?=\\s|$|\\s+for\\b|\\s+with\\b)`,
  'i',
);

const CONTEXT_SKIP_BEFORE_NOUN_RE = /\b(?:like|similar to|already have|have an?|existing|old|current|our old|no|without)\s+(?:a|an|the)?\s*$/i;

export function detectDeliverables(norm: NormalizedInput, segments: CleanSegment[]): Finding[] {
  const findings: Finding[] = [];
  const coveredSpans: SpanLike[] = [];

  for (const seg of segments) {
    VERB_DELIVERABLE_RE.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = VERB_DELIVERABLE_RE.exec(seg.cleanText)) !== null) {
      const matchStart = seg.cleanStart + match.index;
      const matchEnd = matchStart + match[0].length;
      const prefixContext = seg.cleanText.slice(Math.max(0, match.index - 24), match.index);

      if (NEGATION_RE.test(prefixContext) || /\b(?:like|similar to)\s*$/i.test(prefixContext)) {
        continue;
      }

      // Avoid crossing prepositions like "for", "with", "about" inside the filler gap
      const between = match[0].slice((match[1] ?? '').length, match[0].length - (match[2] ?? '').length);
      if (/\b(?:with|for|that|which|from|about|into|like)\b/i.test(between)) {
        continue;
      }

      if (overlapsAny(matchStart, matchEnd, coveredSpans)) {
        continue;
      }

      const finding = createFindingFromClean(norm, matchStart, matchEnd, {
        label: 'confirmed',
        category: 'deliverable',
        topic: 'deliverable',
        reason: `Explicit deliverable requested ("${match[2]?.toLowerCase() ?? 'item'}").`,
        detectorId: 'deliverables',
      });

      if (finding && finding.start !== undefined && finding.end !== undefined) {
        findings.push(finding);
        coveredSpans.push({ start: matchStart, end: matchEnd });

        // Check for coordinated deliverables immediately following (", logo", "and mobile app")
        let cursor = match.index + match[0].length;
        while (cursor < seg.cleanText.length) {
          const tail = seg.cleanText.slice(cursor);
          const coordMatch = COORD_NOUN_RE.exec(tail);
          if (!coordMatch) break;

          const coordFull = coordMatch[0];
          const nounText = coordMatch[1] ?? coordFull;
          const leadOffset = coordFull.indexOf(nounText);
          const cStart = seg.cleanStart + cursor + (leadOffset >= 0 ? leadOffset : 0);
          const cEnd = seg.cleanStart + cursor + coordFull.length;

          if (!overlapsAny(cStart, cEnd, coveredSpans)) {
            const coordFinding = createFindingFromClean(norm, cStart, cEnd, {
              label: 'confirmed',
              category: 'deliverable',
              topic: 'deliverable',
              reason: `Coordinated deliverable requested ("${nounText.toLowerCase()}").`,
              detectorId: 'deliverables',
            });
            if (coordFinding) {
              findings.push(coordFinding);
              coveredSpans.push({ start: cStart, end: cEnd });
            }
          }
          cursor += coordFull.length;
        }
      }
    }

    // Check standalone bullet/line deliverables if no verb-led deliverable matched at segment start
    const standalone = STANDALONE_NOUN_RE.exec(seg.cleanText);
    if (standalone) {
      const mStart = seg.cleanStart + standalone.index;
      const mEnd = mStart + standalone[0].length;
      if (
        !overlapsAny(mStart, mEnd, coveredSpans) &&
        !CONTEXT_SKIP_BEFORE_NOUN_RE.test(seg.cleanText.slice(0, standalone.index))
      ) {
        const finding = createFindingFromClean(norm, mStart, mEnd, {
          label: 'confirmed',
          category: 'deliverable',
          topic: 'deliverable',
          reason: `Explicit deliverable named ("${(standalone[1] ?? standalone[0]).toLowerCase()}").`,
          detectorId: 'deliverables',
        });
        if (finding) {
          findings.push(finding);
          coveredSpans.push({ start: mStart, end: mEnd });
        }
      }
    }
  }

  return findings;
}
