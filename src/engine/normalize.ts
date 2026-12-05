import type { NormalizedInput } from './types';

export const MAX_INPUT_CHARS = 5000;

export interface NormalizeResult {
  normalized: NormalizedInput;
  originalLength: number;
  analyzedLength: number;
  truncated: boolean;
}

const CHAR_REPLACEMENTS: Record<string, string> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201C': '"',
  '\u201D': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u00A0': ' ',
};

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isZeroWidth(ch: string): boolean {
  return ch === '\u200B' || ch === '\u200C' || ch === '\u200D' || ch === '\uFEFF';
}

/**
 * Cleans input up to MAX_INPUT_CHARS while maintaining an exact UTF-16 offset map
 * back to `raw`, ensuring `raw.slice(start, end) === quote` always holds.
 */
export function normalizeInput(rawInput: string): NormalizeResult {
  const originalLength = rawInput.length;
  const truncated = originalLength > MAX_INPUT_CHARS;

  let sliceEnd = truncated ? MAX_INPUT_CHARS : originalLength;
  if (truncated && sliceEnd > 0 && isHighSurrogate(rawInput.charCodeAt(sliceEnd - 1))) {
    sliceEnd -= 1;
  }

  const raw = rawInput.slice(0, sliceEnd);
  const cleanChars: string[] = [];
  const indexMap: number[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === undefined) continue;

    if (isZeroWidth(ch)) {
      continue;
    }

    if (ch === '\r') {
      cleanChars.push('\n');
      indexMap.push(i);
      if (raw[i + 1] === '\n') {
        i += 1;
      }
      continue;
    }

    const mapped = CHAR_REPLACEMENTS[ch] ?? ch;
    cleanChars.push(mapped);
    indexMap.push(i);
  }

  indexMap.push(raw.length);

  return {
    normalized: {
      raw,
      clean: cleanChars.join(''),
      indexMap,
    },
    originalLength,
    analyzedLength: raw.length,
    truncated,
  };
}

/**
 * Maps a clean-string span [cleanStart, cleanEnd) back to exact trimmed indices
 * in `norm.raw`, guaranteeing non-empty exact substring extraction.
 */
export function mapSpanToRaw(
  norm: NormalizedInput,
  cleanStart: number,
  cleanEnd: number,
): { start: number; end: number; quote: string } | null {
  if (cleanStart < 0 || cleanEnd <= cleanStart || cleanEnd > norm.clean.length) {
    return null;
  }

  let start = norm.indexMap[cleanStart];
  let end = norm.indexMap[cleanEnd];
  if (start === undefined || end === undefined) {
    return null;
  }

  while (start < end && /\s/.test(norm.raw[start] ?? '')) {
    start += 1;
  }
  while (end > start && /\s/.test(norm.raw[end - 1] ?? '')) {
    end -= 1;
  }

  if (end <= start) {
    return null;
  }

  return {
    start,
    end,
    quote: norm.raw.slice(start, end),
  };
}
