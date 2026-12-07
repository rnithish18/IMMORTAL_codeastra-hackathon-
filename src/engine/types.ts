export type Label = 'confirmed' | 'unclear' | 'missing';

export type Category =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility'
  | 'vague-term'
  | 'decision';

/**
 * Extension point for Round 3:
 * - 'rule': deterministic browser-side detectors (Round 2)
 * - 'ai': optional quote-verified LLM extraction (Round 3)
 * - 'client-reply': accepted answers from client reply loop (Round 3)
 */
export type FindingSource = 'rule' | 'user' | 'ai' | 'client-reply';

export interface Finding {
  id: string;
  label: Label;
  category: Category;
  topic: string;
  quote?: string;
  start?: number;
  end?: number;
  reason: string;
  source: FindingSource;
  detectorId: string;
  ruleId?: string;
  matchedBy?: string;
  searchedCues?: string[];
  priority?: 1 | 2 | 3;
  /** Optional internal hint used by missing-decision suppression (e.g., 'photos' vs 'text'). */
  aspect?: string;
}

export interface TextSegment {
  /** Segment text in original raw input coordinates: raw.slice(start, end) */
  text: string;
  start: number;
  end: number;
}

export interface NormalizedInput {
  /** The bounded raw string analyzed (<= MAX_INPUT_CHARS). */
  raw: string;
  /** Offset-mapped clean text used by pattern matchers. */
  clean: string;
  /** Maps index i in `clean` (0..clean.length) -> exact UTF-16 index in `raw`. */
  indexMap: number[];
}

export interface BriefEntry {
  id: string;
  label: string;
  value: string;
  isConfirmed: boolean;
  findingIds: string[];
  quotes: string[];
}

export interface BriefDocument {
  summary: string;
  deliverables: BriefEntry;
  features: BriefEntry;
  constraints: BriefEntry;
  dates: BriefEntry;
  responsibilities: BriefEntry;
  openItemsCount: number;
  settledCount: number;
  totalPoints: number;
}

export type ChecklistGroup = 'confirmed' | 'needs-answer';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  group: ChecklistGroup;
  category: Category;
  findingId?: string;
  quote?: string;
}

export interface QuestionItem {
  id: string;
  priority: 1 | 2 | 3;
  topic: string;
  question: string;
  findingIds: string[];
  quotes: string[];
  reason: string;
  suggested?: boolean;
}

export type MessageTone = 'whatsapp' | 'email' | 'formal';

export interface RequirementCard {
  id: string;
  reqCode: string;
  title: string;
  label: Label;
  category: Category;
  topic: string;
  quote?: string;
  start?: number;
  end?: number;
  reason: string;
  findingId: string;
  suggestedDecisions: string[];
}

export interface ReadinessTopicBreakdown {
  topic: string;
  status: 'settled' | 'partly' | 'open';
  evidenceQuotes: string[];
  reason: string;
}

export interface ReadinessArea {
  id: string;
  label: string;
  settledCount: number;
  partlyCount: number;
  totalTopics: number;
  scoreRatio: number;
  summaryText: string;
  topics: ReadinessTopicBreakdown[];
}

export interface ReadinessReport {
  areas: ReadinessArea[];
  settledTopics: number;
  partlyTopics: number;
  totalTopics: number;
}

export interface AnalysisCounts {
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
}

export interface Analysis {
  input: string;
  analyzedLength: number;
  originalLength: number;
  truncated: boolean;
  maxChars: number;
  findings: Finding[];
  counts: AnalysisCounts;
  brief: BriefDocument;
  checklist: ChecklistItem[];
  questions: QuestionItem[];
  durationMs: number;
}

export interface SampleRequest {
  id: string;
  title: string;
  chipLabel: string;
  channel: 'WhatsApp' | 'Email' | 'Chat' | 'Brief' | 'Voice note';
  whatToNotice: string;
  text: string;
}
