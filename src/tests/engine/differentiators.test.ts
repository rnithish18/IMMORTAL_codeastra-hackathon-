import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import {
  CONFIRMATION_DISCLAIMER,
  buildConfirmationSheet,
  exportConfirmationSheetMarkdown,
} from '../../engine/confirmation';
import { formatQuestionsWithTone } from '../../engine/questions';
import { buildReadinessReport } from '../../engine/readiness';
import { buildRequirementCards } from '../../engine/requirements';

describe('Milestone 5B differentiators (engine)', () => {
  it('computes deterministic Readiness counts without risk labels', () => {
    const golden = analyze('Build a modern website quickly');
    const report = buildReadinessReport(golden.findings);

    expect(report.areas.length).toBe(6);
    const scope = report.areas.find((a) => a.id === 'scope');
    const timeline = report.areas.find((a) => a.id === 'timeline');
    expect(scope?.settledCount).toBe(1);
    expect(scope?.totalTopics).toBe(3);
    expect(timeline?.settledCount).toBe(0);
    expect(timeline?.partlyCount).toBe(1);
    expect(timeline?.summaryText).toContain('0 of 1 settled');

    const serialized = JSON.stringify(report).toLowerCase();
    expect(serialized).not.toContain('risk');

    const bakery = analyze(
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
    );
    const bakeryReport = buildReadinessReport(bakery.findings);
    const bakeryScope = bakeryReport.areas.find((a) => a.id === 'scope');
    const bakeryContent = bakeryReport.areas.find((a) => a.id === 'content');
    const bakeryBudget = bakeryReport.areas.find((a) => a.id === 'budget');

    expect(bakeryScope?.settledCount).toBe(2);
    expect(bakeryContent?.settledCount).toBe(2);
    expect(bakeryBudget?.settledCount).toBe(0);
    expect(bakeryBudget?.partlyCount).toBe(1);
  });

  it('builds Confirmation Sheet strictly from Confirmed quotes only', () => {
    const bakery = analyze(
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
    );
    const sheet = buildConfirmationSheet(bakery.findings, bakery.questions);

    expect(sheet.title).toBe('Project confirmation');
    expect(sheet.disclaimer).toBe(CONFIRMATION_DISCLAIMER);

    const quotesText = sheet.confirmedRows.map((r) => r.quote).join(' | ');
    expect(quotesText).toContain('Build a modern website');
    expect(quotesText).toContain('online ordering');
    expect(quotesText).toContain('I will send the photos');
    expect(quotesText).not.toContain('quickly');
    expect(quotesText).not.toContain('around 15k');

    const md = exportConfirmationSheetMarkdown(sheet);
    expect(md).toContain('# Project confirmation');
    expect(md).toContain('What we understood (in your words)');
    expect(md).toContain('Decisions we need from you');
    expect(md).toContain(CONFIRMATION_DISCLAIMER);
  });

  it('builds Requirement DNA cards with sequential REQ IDs and separate feature decisions', () => {
    const bakery = analyze(
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
    );
    const cards = buildRequirementCards(bakery.findings);

    const confirmedCards = cards.filter((c) => c.label === 'confirmed');
    expect(confirmedCards.map((c) => c.reqCode)).toEqual(['REQ-01', 'REQ-02', 'REQ-03']);

    const orderingCard = confirmedCards.find((c) =>
      c.quote?.toLowerCase().includes('online ordering'),
    );
    expect(orderingCard?.suggestedDecisions.length).toBeGreaterThan(0);
    expect(
      orderingCard?.suggestedDecisions.some((d) => d.toLowerCase().includes('payment')),
    ).toBe(true);
  });

  it('formats client questions across WhatsApp, Email, and Formal tones preserving quotes and placeholders', () => {
    const golden = analyze('Build a modern website quickly');

    const wa = formatQuestionsWithTone(golden.questions, 'whatsapp');
    const email = formatQuestionsWithTone(golden.questions, 'email');
    const formal = formatQuestionsWithTone(golden.questions, 'formal');

    for (const msg of [wa, email, formal]) {
      expect(msg).toContain('[Client name]');
      expect(msg).toContain('[Your name]');
      expect(msg).toContain('"quickly"');
    }

    expect(email).toContain('Subject:');
    expect(formal).toContain('Dear [Client name],');
    expect(formal).toContain('Sincerely,');
  });
});
