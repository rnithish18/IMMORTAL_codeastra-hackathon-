import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import { TO_BE_CONFIRMED } from '../../engine/brief';
import { formatQuestionsAsMessage } from '../../engine/questions';

describe('golden and bakery acceptance tests', () => {
  it('passes the Golden test: "Build a modern website quickly"', () => {
    const input = 'Build a modern website quickly';
    const res = analyze(input);

    const confirmed = res.findings.filter((f) => f.label === 'confirmed');
    const unclear = res.findings.filter((f) => f.label === 'unclear');
    const missing = res.findings.filter((f) => f.label === 'missing');

    // Confirmed deliverable (website)
    expect(confirmed.some((f) => f.category === 'deliverable' && f.quote?.includes('website'))).toBe(
      true,
    );

    // Unclear "modern" and "quickly"
    const unclearQuotes = unclear.map((f) => f.quote);
    expect(unclearQuotes).toContain('modern');
    expect(unclearQuotes).toContain('quickly');

    // Missing: pages, features, content owner, deadline, budget, definition of done
    const missingTopics = missing.map((f) => f.topic);
    expect(missingTopics).toEqual(
      expect.arrayContaining([
        'pages',
        'features',
        'content owner',
        'deadline',
        'budget',
        'done criteria',
      ]),
    );

    // Unresolved brief sections strictly equal To be confirmed
    expect(res.brief.features.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.constraints.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.dates.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.responsibilities.value).toBe(TO_BE_CONFIRMED);

    // Questions sorted with priority 1 items first, citing client's quote when present
    expect(res.questions.length).toBeGreaterThan(0);
    for (let i = 1; i < res.questions.length; i += 1) {
      expect(res.questions[i]!.priority).toBeGreaterThanOrEqual(res.questions[i - 1]!.priority);
    }
    expect(res.questions[0]?.priority).toBe(1);
    const deadlineQuestion = res.questions.find((q) => q.topic === 'deadline');
    expect(deadlineQuestion?.question).toContain('"quickly"');

    const msg = formatQuestionsAsMessage(res.questions);
    expect(msg).toContain('1.');
    expect(msg).toContain('"quickly"');
  });

  it('passes the Bakery test', () => {
    const input =
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.';
    const res = analyze(input);

    const confirmed = res.findings.filter((f) => f.label === 'confirmed');
    const unclear = res.findings.filter((f) => f.label === 'unclear');
    const missing = res.findings.filter((f) => f.label === 'missing');

    // Confirmed: website, online ordering, photos from client
    expect(confirmed.some((f) => f.category === 'deliverable' && f.quote?.includes('website'))).toBe(
      true,
    );
    expect(
      confirmed.some((f) => f.category === 'feature' && f.quote?.toLowerCase().includes('online ordering')),
    ).toBe(true);
    expect(
      confirmed.some(
        (f) => f.category === 'responsibility' && f.quote?.toLowerCase().includes('photos'),
      ),
    ).toBe(true);

    // Unclear: modern, quickly, around 15k
    const unclearQuotes = unclear.map((f) => f.quote);
    expect(unclearQuotes).toContain('modern');
    expect(unclearQuotes).toContain('quickly');
    expect(unclearQuotes).toContain('around 15k');

    // Missing: pages, deadline, text owner, hosting, done criteria (plus budget since "around 15k" is unclear)
    const missingTopics = missing.map((f) => f.topic);
    expect(missingTopics).toEqual(
      expect.arrayContaining(['pages', 'deadline', 'text owner', 'hosting', 'done criteria', 'budget']),
    );

    // Brief does not treat "quickly" or "around 15k" as confirmed
    expect(res.brief.dates.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.constraints.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.deliverables.value).toContain('Build a modern website');
    expect(res.brief.features.value).toContain('online ordering');
    expect(res.brief.responsibilities.value).toContain('I will send the photos');
  });
});
