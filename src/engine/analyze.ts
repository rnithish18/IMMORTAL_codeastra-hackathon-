import { buildBrief, buildChecklist } from './brief';
import { detectApproximations } from './detectors/approximations';
import { detectConstraints } from './detectors/constraints';
import { detectDates } from './detectors/dates';
import { detectDeliverables } from './detectors/deliverables';
import { detectFeatures } from './detectors/features';
import { detectResponsibilities } from './detectors/responsibilities';
import type { SpanLike } from './detectors/shared';
import { detectVagueTerms } from './detectors/vague';
import { detectMissingDecisions } from './missing';
import { MAX_INPUT_CHARS, normalizeInput } from './normalize';
import { buildQuestions } from './questions';
import { splitSegments } from './sentences';
import type { Analysis, Finding } from './types';

function toRawSpans(findings: readonly Finding[]): SpanLike[] {
  return findings
    .filter((f): f is Finding & { start: number; end: number } => f.start !== undefined && f.end !== undefined)
    .map((f) => ({ start: f.start, end: f.end }));
}

export function dedupeFindings(rawInput: string, candidates: readonly Finding[]): Finding[] {
  // Invariant 1 enforcement: never emit a confirmed/unclear finding without exact slice match
  const valid = candidates.filter((f) => {
    if (f.label === 'missing') return true;
    if (f.start === undefined || f.end === undefined || f.quote === undefined) return false;
    return rawInput.slice(f.start, f.end) === f.quote;
  });

  // Sort deterministically: start asc, longer span first, confirmed before unclear
  const sorted = [...valid].sort((a, b) => {
    const sa = a.start ?? Number.MAX_SAFE_INTEGER;
    const sb = b.start ?? Number.MAX_SAFE_INTEGER;
    if (sa !== sb) return sa - sb;
    const la = (a.end ?? 0) - sa;
    const lb = (b.end ?? 0) - sb;
    if (la !== lb) return lb - la;
    if (a.label !== b.label) return a.label === 'confirmed' ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  const kept: Finding[] = [];
  for (const item of sorted) {
    if (item.start === undefined || item.end === undefined) {
      kept.push(item);
      continue;
    }

    const iStart = item.start;
    const iEnd = item.end;

    const hasSameLabelDuplicate = kept.some((k) => {
      if (k.start === undefined || k.end === undefined) return false;
      if (k.label !== item.label) return false;
      const overlaps = iStart < k.end && iEnd > k.start;
      if (!overlaps) return false;
      // Same span -> duplicate; or same category overlapping -> keep the earlier/broader match
      const sameSpan = k.start === iStart && k.end === iEnd;
      const sameCategory = k.category === item.category;
      return sameSpan || sameCategory;
    });

    if (!hasSameLabelDuplicate) {
      kept.push(item);
    }
  }

  return kept;
}

export interface AnalyzeOptions {
  customVagueTerms?: readonly string[];
}

/**
 * Pure deterministic analysis pipeline.
 * Extension hook for Round 3: additional findings with source 'ai' or 'client-reply'
 * can be merged after rule detectors and re-fed into buildBrief / buildChecklist / buildQuestions.
 */
export function analyze(input: string, options?: AnalyzeOptions): Analysis {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const normResult = normalizeInput(input);
  const { normalized, originalLength, analyzedLength, truncated } = normResult;

  if (!normalized.clean.trim()) {
    const emptyFindings: Finding[] = [];
    const brief = buildBrief(emptyFindings);
    const checklist = buildChecklist(emptyFindings);
    const questions = buildQuestions(emptyFindings);
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      input,
      analyzedLength,
      originalLength,
      truncated,
      maxChars: MAX_INPUT_CHARS,
      findings: emptyFindings,
      counts: { confirmed: 0, unclear: 0, missing: 0, total: 0 },
      brief,
      checklist,
      questions,
      durationMs: Math.max(0, t1 - t0),
    };
  }

  const segments = splitSegments(normalized);
  const deliverables = detectDeliverables(normalized, segments);
  const approx = detectApproximations(normalized, segments);
  const approxRawSpans = toRawSpans(approx.findings);

  const features = detectFeatures(normalized, segments, toRawSpans(deliverables));
  const constraints = detectConstraints(normalized, segments, approxRawSpans);
  const dates = detectDates(normalized, segments, approxRawSpans);
  const responsibilities = detectResponsibilities(normalized, segments);

  const preVagueUnclear = [
    ...approx.findings,
    ...constraints.filter((f) => f.label === 'unclear'),
    ...dates.filter((f) => f.label === 'unclear'),
    ...responsibilities.filter((f) => f.label === 'unclear'),
  ];
  const vague = detectVagueTerms(
    normalized,
    segments,
    toRawSpans(preVagueUnclear),
    options?.customVagueTerms ?? [],
  );

  const spanned = dedupeFindings(input, [
    ...deliverables,
    ...features,
    ...constraints,
    ...dates,
    ...responsibilities,
    ...approx.findings,
    ...vague,
  ]);

  const missing = detectMissingDecisions(normalized, spanned).sort(
    (a, b) => (a.priority ?? 2) - (b.priority ?? 2),
  );

  const findings = [...spanned, ...missing];
  const confirmedCount = findings.filter((f) => f.label === 'confirmed').length;
  const unclearCount = findings.filter((f) => f.label === 'unclear').length;
  const missingCount = missing.length;

  const brief = buildBrief(findings);
  const checklist = buildChecklist(findings);
  const questions = buildQuestions(findings);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    input,
    analyzedLength,
    originalLength,
    truncated,
    maxChars: MAX_INPUT_CHARS,
    findings,
    counts: {
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      total: findings.length,
    },
    brief,
    checklist,
    questions,
    durationMs: Math.max(0, t1 - t0),
  };
}
