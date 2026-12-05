import { mapSpanToRaw } from './normalize';
import type { NormalizedInput, TextSegment } from './types';

export interface CleanSegment extends TextSegment {
  cleanStart: number;
  cleanEnd: number;
  cleanText: string;
}

const ABBREV_DOT_RE = /\b(?:rs|mr|mrs|ms|dr|vs|approx|e\.g|i\.e|etc|no|st|rd|th)$/i;

function isBulletPrefix(line: string, offset: number): number {
  const rest = line.slice(offset);
  const bulletMatch = /^(?:[-*•▪◦]+|\d{1,2}[.)])\s+/.exec(rest);
  return bulletMatch ? bulletMatch[0].length : 0;
}

function isSentenceDot(clean: string, idx: number): boolean {
  const ch = clean[idx];
  if (ch !== '.') return false;

  const prev = clean[idx - 1] ?? '';
  const next = clean[idx + 1] ?? '';

  // Decimal number or domain/version like 1.5, 2.0, next.js, example.com
  if (/\d/.test(prev) && /\d/.test(next)) return false;
  if (/[a-z0-9]/i.test(prev) && /[a-z0-9]/i.test(next)) return false;

  // Ellipsis ... -> treat end of ellipsis as boundary
  if (next === '.') return false;

  // Numbered list marker at start of line/input like "1. Website" -> do not split on dot
  const linePrefix = clean.slice(clean.lastIndexOf('\n', idx - 1) + 1, idx);
  if (/^\s*\d{1,2}$/.test(linePrefix)) {
    return false;
  }

  // Abbreviation before dot (Rs. 15k, etc. Wait: if "etc." is followed by uppercase or end, still fine)
  const lookback = clean.slice(Math.max(0, idx - 8), idx);
  if (ABBREV_DOT_RE.test(lookback) && /\s+[a-z0-9₹$]/i.test(clean.slice(idx + 1, idx + 4))) {
    return false;
  }

  return next === '' || /\s/.test(next);
}

/**
 * Splits normalized text into chat/email segments while preserving exact offsets.
 * Handles line breaks, bullets (-, *, 1.), ellipsis (...), emoji, and unpunctuated fragments.
 */
export function splitSegments(norm: NormalizedInput): CleanSegment[] {
  const { clean } = norm;
  const segments: CleanSegment[] = [];
  let segStart = 0;

  const pushSegment = (rawStart: number, rawEnd: number) => {
    let s = rawStart;
    let e = rawEnd;
    while (s < e && /\s/.test(clean[s] ?? '')) s += 1;
    while (e > s && /\s/.test(clean[e - 1] ?? '')) e -= 1;
    if (s >= e) return;

    const bulletLen = isBulletPrefix(clean, s);
    if (bulletLen > 0 && s + bulletLen < e) {
      s += bulletLen;
      while (s < e && /\s/.test(clean[s] ?? '')) s += 1;
    }

    // Trim trailing boundary punctuation except meaningful dots in abbreviations like "etc."
    while (e > s && (clean[e - 1] === '!' || clean[e - 1] === '?' || clean[e - 1] === ';')) {
      // Keep '?' on explicit question clauses so responsibility/question detectors can see it!
      if (clean[e - 1] === '?') break;
      e -= 1;
    }
    if (e > s && clean[e - 1] === '.' && !/\betc\.$/i.test(clean.slice(s, e))) {
      e -= 1;
    }

    while (e > s && /\s/.test(clean[e - 1] ?? '')) e -= 1;
    if (s >= e) return;

    const mapped = mapSpanToRaw(norm, s, e);
    if (!mapped) return;

    segments.push({
      cleanStart: s,
      cleanEnd: e,
      cleanText: clean.slice(s, e),
      text: mapped.quote,
      start: mapped.start,
      end: mapped.end,
    });
  };

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (ch === '\n' || ch === '!' || ch === '?' || ch === ';') {
      pushSegment(segStart, ch === '?' ? i + 1 : i);
      segStart = i + 1;
      continue;
    }

    if (ch === '.' && clean[i + 1] === '.' && clean[i + 2] === '.') {
      pushSegment(segStart, i);
      while (clean[i + 1] === '.') i += 1;
      segStart = i + 1;
      continue;
    }

    if (ch === '.' && isSentenceDot(clean, i)) {
      pushSegment(segStart, i);
      segStart = i + 1;
    }
  }

  if (segStart < clean.length) {
    pushSegment(segStart, clean.length);
  }

  return segments;
}
