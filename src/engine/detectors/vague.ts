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
): Finding[] {
  const findings: Finding[] = [];
  const coveredRaw: SpanLike[] = [...alreadyFlaggedUnclearRawSpans];

  for (const seg of segments) {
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
  }

  return findings;
}
