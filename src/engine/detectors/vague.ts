import vagueLexicon from '../lexicons/vague.json';
import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, escapeRegex, overlapsAny, type SpanLike } from './shared';

interface VagueEntry {
  term: string;
  reason: string;
  priority: number;
  group: string;
  questionHint: string;
}

const ENTRIES: VagueEntry[] = [...(vagueLexicon as VagueEntry[])].sort(
  (a, b) => b.term.length - a.term.length,
);

const ENTRY_MAP = new Map<string, VagueEntry>(
  ENTRIES.map((e) => [e.term.toLowerCase(), e]),
);

const COMBINED_VAGUE_RE = new RegExp(
  `(${ENTRIES.map((e) => escapeRegex(e.term)).join('|')})`,
  'gi',
);

const GREETING_SKIP_RE = /^(?:morning|afternoon|evening|night|day|regards|wishes|luck|regards,)/i;
const JAISE_COMPARISON_RE = /\bjaise\s+[a-z0-9][a-z0-9.-]{1,28}(?:\s+(?:site|app|website|store))?\b/gi;

function isValidBoundary(text: string, start: number, end: number): boolean {
  const before = text[start - 1] ?? '';
  const after = text[end] ?? '';
  if (/[a-z0-9_]/i.test(before)) return false;
  if (/[a-z0-9_]/i.test(after)) return false;
  return true;
}

export function detectVagueTerms(
  norm: NormalizedInput,
  segments: CleanSegment[],
  alreadyFlaggedUnclearRawSpans: readonly SpanLike[] = [],
  customVagueTerms: readonly string[] = [],
): Finding[] {
  const findings: Finding[] = [];
  const coveredRaw: SpanLike[] = [...alreadyFlaggedUnclearRawSpans];

  for (const seg of segments) {
    // Dynamic Hinglish comparative pattern: "jaise Amazon", "jaise Flipkart", etc.
    JAISE_COMPARISON_RE.lastIndex = 0;
    let jm: RegExpExecArray | null;
    while ((jm = JAISE_COMPARISON_RE.exec(seg.cleanText)) !== null) {
      const cleanStart = seg.cleanStart + jm.index;
      const cleanEnd = cleanStart + jm[0].length;
      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'unclear',
        category: 'vague-term',
        topic: 'design-style',
        reason: `Comparative Hinglish reference ("${jm[0]}") without stating exact required features or design specifics.`,
        detectorId: 'vague:jaise',
        ruleId: 'vague.jaise-comparison',
        matchedBy: `pattern: "jaise <reference>" ("${jm[0]}")`,
        priority: 3,
      });
      if (f && f.start !== undefined && f.end !== undefined && !overlapsAny(f.start, f.end, coveredRaw)) {
        findings.push(f);
        coveredRaw.push({ start: f.start, end: f.end });
      }
    }

    COMBINED_VAGUE_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = COMBINED_VAGUE_RE.exec(seg.cleanText)) !== null) {
      const localStart = m.index;
      const localEnd = localStart + m[0].length;
      if (!isValidBoundary(seg.cleanText, localStart, localEnd)) {
        continue;
      }

      const lower = m[0].toLowerCase();
      const entry = ENTRY_MAP.get(lower);
      if (!entry) continue;

      const afterText = seg.cleanText.slice(localEnd).trimStart();
      if ((lower === 'good' || lower === 'best') && GREETING_SKIP_RE.test(afterText)) {
        continue;
      }
      if (lower === 'fast' && /^food\b/i.test(afterText)) {
        continue;
      }

      const cleanStart = seg.cleanStart + localStart;
      const cleanEnd = seg.cleanStart + localEnd;
      const priority = entry.priority === 1 ? 1 : entry.priority === 3 ? 3 : 2;
      const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
        label: 'unclear',
        category: 'vague-term',
        topic: entry.group,
        reason: entry.reason,
        detectorId: 'vague',
        ruleId: `vague.lexicon.${entry.group}`,
        matchedBy: `lexicon entry: "${entry.term}"`,
        priority,
      });
      if (f && f.start !== undefined && f.end !== undefined) {
        if (overlapsAny(f.start, f.end, coveredRaw)) {
          continue;
        }
        findings.push(f);
        coveredRaw.push({ start: f.start, end: f.end });
      }
    }

    if (customVagueTerms.length > 0) {
      const cleanCustom = [...new Set(customVagueTerms.map((t) => t.trim()).filter((t) => t.length >= 2))]
        .sort((a, b) => b.length - a.length);
      if (cleanCustom.length > 0) {
        const customRe = new RegExp(`(${cleanCustom.map(escapeRegex).join('|')})`, 'gi');
        let cm: RegExpExecArray | null;
        while ((cm = customRe.exec(seg.cleanText)) !== null) {
          const cStartLocal = cm.index;
          const cEndLocal = cStartLocal + cm[0].length;
          if (!isValidBoundary(seg.cleanText, cStartLocal, cEndLocal)) continue;
          const f = createFindingFromClean(
            norm,
            seg.cleanStart + cStartLocal,
            seg.cleanStart + cEndLocal,
            {
              label: 'unclear',
              category: 'vague-term',
              topic: 'custom',
              reason: `Flagged by your personal dictionary ("${cm[0]}") — clarify before starting.`,
              detectorId: 'vague:custom',
              ruleId: 'vague.custom-dictionary',
              matchedBy: 'your dictionary',
              priority: 2,
            },
          );
          if (f && f.start !== undefined && f.end !== undefined && !overlapsAny(f.start, f.end, coveredRaw)) {
            findings.push(f);
            coveredRaw.push({ start: f.start, end: f.end });
          }
        }
      }
    }
  }

  return findings;
}
