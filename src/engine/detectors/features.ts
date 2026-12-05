import featuresLexicon from '../lexicons/features.json';
import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, escapeRegex, overlapsAny, type SpanLike } from './shared';

const CUES = [...featuresLexicon.cues].sort((a, b) => b.length - a.length);
const NOUNS = [...featuresLexicon.nouns].sort((a, b) => b.length - a.length);
const NEGATIONS = featuresLexicon.negations;

const CUE_ALT = CUES.map(escapeRegex).join('|');
const NOUN_ALT = NOUNS.map(escapeRegex).join('|');
const NEGATION_RE = new RegExp(`(?:^|\\s)(?:${NEGATIONS.map(escapeRegex).join('|')})\\s+$`, 'i');

// Cue + clause containing explicit capability (stops before comma, next sentence, or trailing question)
const CUE_CLAUSE_RE = new RegExp(
  `\\b(${CUE_ALT})\\s+([^,;\\n]+?)(?=$|[,;\\n]|\\s+and\\s+(?:also\\s+)?(?:${CUE_ALT})\\b)`,
  'gi',
);

const NOUN_RE = new RegExp(`\\b(${NOUN_ALT})\\b`, 'gi');
const HAS_NOUN_RE = new RegExp(`\\b(?:${NOUN_ALT})\\b`, 'i');

// Action-oriented clauses after "option to / ability to / users can / I want users to"
const ACTION_CUE_RE = /\b(option to|ability to|i want users to|i want customers to|users should be able to|users can|customers can|visitors can|allow users to|must allow)\b/i;

export function detectFeatures(
  norm: NormalizedInput,
  segments: CleanSegment[],
  deliverableRawSpans: readonly SpanLike[],
): Finding[] {
  const findings: Finding[] = [];
  const coveredRaw: SpanLike[] = [];

  for (const seg of segments) {
    // 1) Look for explicit cue + clause containing either an action verb or a feature noun
    CUE_CLAUSE_RE.lastIndex = 0;
    let cueMatch: RegExpExecArray | null;
    while ((cueMatch = CUE_CLAUSE_RE.exec(seg.cleanText)) !== null) {
      const fullPhrase = cueMatch[0];
      const cueText = cueMatch[1] ?? '';
      const bodyText = cueMatch[2] ?? '';
      const localStart = cueMatch.index;
      const cleanStart = seg.cleanStart + localStart;
      const cleanEnd = cleanStart + fullPhrase.length;

      // Skip negated cue phrases like "don't want with login"
      const pre = seg.cleanText.slice(Math.max(0, localStart - 20), localStart);
      if (NEGATION_RE.test(pre) || NEGATION_RE.test(`${bodyText.slice(0, 12)} `)) {
        continue;
      }

      const hasFeatureNoun = HAS_NOUN_RE.test(bodyText);
      const isActionCue = ACTION_CUE_RE.test(cueText);

      // Avoid false positives on generic "with a modern look" or "with ₹15k budget"
      if (!hasFeatureNoun && !isActionCue) {
        continue;
      }

      // If the cue is "with" or "include" followed by a comma-separated list of feature nouns,
      // extract individual feature nouns cleanly below; otherwise quote the clause!
      NOUN_RE.lastIndex = 0;
      const nounMatches = [...bodyText.matchAll(NOUN_RE)];
      if (/^(?:with|include|includes|including)$/i.test(cueText) && nounMatches.length > 1) {
        continue;
      }

      // If negated right before the noun inside the body (e.g. "with no login"), skip so exclusions handle it
      if (/\b(?:no|without|zero)\s+$/i.test(bodyText.slice(0, nounMatches[0]?.index ?? 0))) {
        continue;
      }

      const finding = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'confirmed',
        category: 'feature',
        topic: 'feature',
        reason: 'Explicit feature or capability requested.',
        detectorId: 'features',
      });
      if (finding && finding.start !== undefined && finding.end !== undefined) {
        if (overlapsAny(finding.start, finding.end, coveredRaw) || overlapsAny(finding.start, finding.end, deliverableRawSpans)) {
          continue;
        }
        findings.push(finding);
        coveredRaw.push({ start: finding.start, end: finding.end });
      }
    }

    // 2) Catch standalone or list-separated feature nouns not already inside a matched cue clause or deliverable
    NOUN_RE.lastIndex = 0;
    let nounMatch: RegExpExecArray | null;
    while ((nounMatch = NOUN_RE.exec(seg.cleanText)) !== null) {
      const nStart = seg.cleanStart + nounMatch.index;
      const nEnd = nStart + nounMatch[0].length;

      const pre = seg.cleanText.slice(Math.max(0, nounMatch.index - 24), nounMatch.index);
      if (NEGATION_RE.test(pre)) {
        continue;
      }

      // Avoid matching "blog" or "dashboard" when preceded by "like our", "existing", "old", "my"
      if (/\b(?:like|similar to|already have|existing|old|current)\s+(?:a|an|the|our|my)?\s*$/i.test(pre)) {
        continue;
      }

      // Guard "blog" / "chat" / "search" when part of a responsibility phrase ("write the blog posts")
      if (/\b(?:write|send|provide|share)\s+(?:the|my|our)?\s*$/i.test(pre)) {
        continue;
      }

      const finding = createFindingFromClean(norm, nStart, nEnd, {
        label: 'confirmed',
        category: 'feature',
        topic: 'feature',
        reason: `Explicit feature requested ("${nounMatch[0].toLowerCase()}").`,
        detectorId: 'features',
      });
      if (finding && finding.start !== undefined && finding.end !== undefined) {
        if (overlapsAny(finding.start, finding.end, coveredRaw) || overlapsAny(finding.start, finding.end, deliverableRawSpans)) {
          continue;
        }
        findings.push(finding);
        coveredRaw.push({ start: finding.start, end: finding.end });
      }
    }
  }

  return findings;
}
