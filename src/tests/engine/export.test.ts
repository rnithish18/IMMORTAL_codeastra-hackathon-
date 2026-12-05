import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import {
  briefStateFromAnalysis,
  exportBriefMarkdown,
  exportChecklistMarkdown,
  exportFullMarkdown,
  exportFullPlainText,
} from '../../engine/export';

describe('export serializers', () => {
  it('exports brief, checklist, and full markdown/plain-text cleanly with user edits', () => {
    const analysis = analyze(
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
    );
    const edited = {
      ...briefStateFromAnalysis(analysis),
      dates: 'Confirmed via call: 2026-12-22',
    };

    const briefMd = exportBriefMarkdown(analysis, edited);
    expect(briefMd).toContain('# Project Brief');
    expect(briefMd).toContain('Confirmed via call: 2026-12-22');
    expect(briefMd).toContain('Build a modern website');

    const checklistMd = exportChecklistMarkdown(analysis.checklist);
    expect(checklistMd).toContain('## Confirmed Items');
    expect(checklistMd).toContain('## Needs Client Answer');
    expect(checklistMd).toContain('online ordering');

    const fullMd = exportFullMarkdown(analysis, edited, analysis.checklist, analysis.questions);
    expect(fullMd).toContain('# Questions for Client');
    expect(fullMd).toContain('Draft — review before sending');

    const fullTxt = exportFullPlainText(analysis, edited, analysis.checklist, analysis.questions);
    expect(fullTxt).toContain('PROJECT BRIEF');
    expect(fullTxt).toContain('QUESTIONS FOR CLIENT');
  });
});
