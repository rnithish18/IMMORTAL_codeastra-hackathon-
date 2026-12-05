import { formatQuestionsAsMessage } from './questions';
import type { Analysis, ChecklistItem, QuestionItem } from './types';

export interface EditableBriefState {
  summary: string;
  deliverables: string;
  features: string;
  constraints: string;
  dates: string;
  responsibilities: string;
}

export function briefStateFromAnalysis(analysis: Analysis): EditableBriefState {
  const { brief } = analysis;
  return {
    summary: brief.summary,
    deliverables: brief.deliverables.value,
    features: brief.features.value,
    constraints: brief.constraints.value,
    dates: brief.dates.value,
    responsibilities: brief.responsibilities.value,
  };
}

export function exportBriefMarkdown(
  analysis: Analysis,
  briefState: EditableBriefState = briefStateFromAnalysis(analysis),
): string {
  return [
    '# Project Brief (Draft — Verified From Client Request)',
    '',
    `> Settled points: ${analysis.brief.settledCount} of ${analysis.brief.totalPoints} (${analysis.brief.openItemsCount} open)`,
    '',
    `## Summary`,
    briefState.summary,
    '',
    `## Deliverables`,
    briefState.deliverables,
    '',
    `## Confirmed Features`,
    briefState.features,
    '',
    `## Constraints & Scope Bounds`,
    briefState.constraints,
    '',
    `## Confirmed Dates & Deadlines`,
    briefState.dates,
    '',
    `## Responsibilities & Ownership`,
    briefState.responsibilities,
  ].join('\n');
}

export function exportChecklistMarkdown(items: readonly ChecklistItem[]): string {
  const confirmed = items.filter((i) => i.group === 'confirmed');
  const needsAnswer = items.filter((i) => i.group === 'needs-answer');

  const lines: string[] = ['# Deliverables & Verification Checklist', '', '## Confirmed Items'];
  if (confirmed.length === 0) {
    lines.push('- [ ] To be confirmed (no explicit deliverables/features extracted yet)');
  } else {
    for (const item of confirmed) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }

  lines.push('', '## Needs Client Answer');
  if (needsAnswer.length === 0) {
    lines.push('- [x] All open questions settled');
  } else {
    for (const item of needsAnswer) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }

  return lines.join('\n');
}

export function exportFullMarkdown(
  analysis: Analysis,
  briefState: EditableBriefState,
  checklist: readonly ChecklistItem[],
  questions: readonly QuestionItem[],
): string {
  return [
    exportBriefMarkdown(analysis, briefState),
    '',
    '---',
    '',
    exportChecklistMarkdown(checklist),
    '',
    '---',
    '',
    '# Questions for Client',
    '',
    formatQuestionsAsMessage(questions),
    '',
    '---',
    '_Generated locally by BriefReady. Draft — review before sending._',
  ].join('\n');
}

export function exportFullPlainText(
  analysis: Analysis,
  briefState: EditableBriefState,
  checklist: readonly ChecklistItem[],
  questions: readonly QuestionItem[],
): string {
  const confirmed = checklist.filter((i) => i.group === 'confirmed');
  const needsAnswer = checklist.filter((i) => i.group === 'needs-answer');

  return [
    'PROJECT BRIEF (DRAFT — VERIFIED FROM CLIENT REQUEST)',
    `Settled points: ${analysis.brief.settledCount} of ${analysis.brief.totalPoints} (${analysis.brief.openItemsCount} open)`,
    '',
    `Summary: ${briefState.summary}`,
    `Deliverables: ${briefState.deliverables}`,
    `Confirmed Features: ${briefState.features}`,
    `Constraints: ${briefState.constraints}`,
    `Dates & Deadlines: ${briefState.dates}`,
    `Responsibilities: ${briefState.responsibilities}`,
    '',
    'DELIVERABLES CHECKLIST',
    ...(confirmed.length > 0
      ? confirmed.map((i) => `[${i.checked ? 'x' : ' '}] ${i.text}`)
      : ['[ ] To be confirmed']),
    '',
    'NEEDS CLIENT ANSWER',
    ...(needsAnswer.length > 0
      ? needsAnswer.map((i) => `[${i.checked ? 'x' : ' '}] ${i.text}`)
      : ['[x] All open questions settled']),
    '',
    'QUESTIONS FOR CLIENT',
    formatQuestionsAsMessage(questions),
  ].join('\n');
}
