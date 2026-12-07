const STORAGE_KEY = 'briefready-my-words';
export const MAX_CUSTOM_WORDS = 100;
export const MAX_CUSTOM_WORD_LENGTH = 60;
export const MAX_CUSTOM_DICT_BYTES = 16 * 1024;

const HAS_HTML_OR_CONTROL_RE = /[<>]|\p{C}/u;

export function sanitizeCustomTerm(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > MAX_CUSTOM_WORD_LENGTH) {
    return null;
  }
  if (HAS_HTML_OR_CONTROL_RE.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function loadCustomWords(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      typeof window.localStorage?.getItem === 'function'
        ? window.localStorage.getItem(STORAGE_KEY)
        : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const valid = sanitizeCustomTerm(item);
      if (!valid) continue;
      const key = valid.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(valid);
      }
      if (out.length >= MAX_CUSTOM_WORDS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function saveCustomWords(words: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearCustomWords(): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.localStorage?.removeItem === 'function') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportCustomWordsJson(words: readonly string[]): string {
  return JSON.stringify({ version: 1, words: [...words] }, null, 2);
}

export function parseAndValidateCustomWordsJson(
  rawJson: string,
): { ok: true; words: string[] } | { ok: false; error: string } {
  if (rawJson.length > MAX_CUSTOM_DICT_BYTES) {
    return {
      ok: false,
      error: `File is too large (max ${MAX_CUSTOM_DICT_BYTES / 1024} KB).`,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    (parsed as { version?: unknown }).version !== 1 ||
    !Array.isArray((parsed as { words?: unknown }).words)
  ) {
    return {
      ok: false,
      error: 'JSON must be an object with { "version": 1, "words": [...] }.',
    };
  }

  const rawWords = (parsed as { words: unknown[] }).words;
  if (rawWords.length > MAX_CUSTOM_WORDS) {
    return {
      ok: false,
      error: `Dictionary supports at most ${MAX_CUSTOM_WORDS} phrases.`,
    };
  }

  const clean: string[] = [];
  const seen = new Set<string>();
  for (const item of rawWords) {
    if (typeof item !== 'string') {
      return { ok: false, error: 'Every entry in "words" must be plain text.' };
    }
    if (HAS_HTML_OR_CONTROL_RE.test(item)) {
      return { ok: false, error: 'HTML tags and control characters are not allowed.' };
    }
    const sanitized = sanitizeCustomTerm(item);
    if (!sanitized) {
      return {
        ok: false,
        error: `Each phrase must be 2 to ${MAX_CUSTOM_WORD_LENGTH} characters.`,
      };
    }
    const key = sanitized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      clean.push(sanitized);
    }
  }

  return { ok: true, words: clean };
}
