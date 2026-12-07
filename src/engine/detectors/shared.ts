import { mapSpanToRaw } from '../normalize';
import type { Category, Finding, Label, NormalizedInput } from '../types';

export interface SpanLike {
  start: number;
  end: number;
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function overlapsAny(start: number, end: number, spans: readonly SpanLike[]): boolean {
  return spans.some((s) => start < s.end && end > s.start);
}

export function createFindingFromClean(
  norm: NormalizedInput,
  cleanStart: number,
  cleanEnd: number,
  meta: {
    label: Label;
    category: Category;
    topic: string;
    reason: string;
    detectorId: string;
    ruleId?: string;
    matchedBy?: string;
    priority?: 1 | 2 | 3;
    aspect?: string;
  },
): Finding | null {
  const mapped = mapSpanToRaw(norm, cleanStart, cleanEnd);
  if (!mapped) return null;

  return {
    id: `${meta.detectorId}:${mapped.start}:${mapped.end}`,
    label: meta.label,
    category: meta.category,
    topic: meta.topic,
    quote: mapped.quote,
    start: mapped.start,
    end: mapped.end,
    reason: meta.reason,
    source: 'rule',
    detectorId: meta.detectorId,
    ruleId: meta.ruleId ?? meta.detectorId,
    matchedBy: meta.matchedBy,
    priority: meta.priority,
    aspect: meta.aspect,
  };
}
