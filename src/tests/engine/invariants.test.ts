import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import { TO_BE_CONFIRMED, buildBrief } from '../../engine/brief';
import { SAMPLE_REQUESTS } from '../../engine/samples';

const EXTRA_REQUESTS = [
  'Need a React dashboard by 15/12. Budget ₹50,000. We will provide logo and text. Hosting on Vercel. Done when tested.',
  'Hi pls make a simple portfolio blog, maybe 4 pages, budget ~10k, urgent!!',
  'Create an Android and iOS app for students with login, search, notifications. Budget $2,500. Launch in 3 weeks.',
  'Redesign landing page with contact form and analytics. No backend. In Next.js. Need it before Diwali.',
  'Looking for a logo and pitch deck, something like Stripe, clean and minimal, around 2 weeks.',
  '1. Build an online store in Shopify\n2. 10 products, cart, checkout\n3. I will share photos and descriptions\n4. Budget INR 30,000\n5. Target audience is shoppers',
];

const ALL_INPUTS = [...SAMPLE_REQUESTS.map((s) => s.text), ...EXTRA_REQUESTS];

describe('non-negotiable invariants across 12 realistic requests', () => {
  it('enforces exact quote substring offsets on every Confirmed and Unclear finding', () => {
    for (const text of ALL_INPUTS) {
      const analysis = analyze(text);
      for (const f of analysis.findings) {
        if (f.label === 'confirmed' || f.label === 'unclear') {
          expect(f.quote).toBeTypeOf('string');
          expect(f.quote?.length).toBeGreaterThan(0);
          expect(f.start).toBeTypeOf('number');
          expect(f.end).toBeTypeOf('number');
          expect(text.slice(f.start, f.end)).toBe(f.quote);
        } else {
          expect(f.quote).toBeUndefined();
          expect(f.start).toBeUndefined();
          expect(f.end).toBeUndefined();
        }
      }
    }
  });

  it('guarantees the brief generator reads ONLY Confirmed findings and unresolved fields equal "To be confirmed"', () => {
    for (const text of ALL_INPUTS) {
      const analysis = analyze(text);
      const confirmedOnly = analysis.findings.filter((f) => f.label === 'confirmed');
      const briefFromConfirmedOnly = buildBrief(confirmedOnly);

      expect(analysis.brief.summary).toBe(briefFromConfirmedOnly.summary);
      expect(analysis.brief.deliverables.value).toBe(briefFromConfirmedOnly.deliverables.value);
      expect(analysis.brief.features.value).toBe(briefFromConfirmedOnly.features.value);
      expect(analysis.brief.constraints.value).toBe(briefFromConfirmedOnly.constraints.value);
      expect(analysis.brief.dates.value).toBe(briefFromConfirmedOnly.dates.value);
      expect(analysis.brief.responsibilities.value).toBe(briefFromConfirmedOnly.responsibilities.value);

      const entries = [
        analysis.brief.deliverables,
        analysis.brief.features,
        analysis.brief.constraints,
        analysis.brief.dates,
        analysis.brief.responsibilities,
      ];
      for (const entry of entries) {
        if (!entry.isConfirmed) {
          expect(entry.value).toBe(TO_BE_CONFIRMED);
        }
      }

      // Standalone Unclear quotes (not inside any Confirmed quote) must never appear in brief facts
      const confirmedQuotes = confirmedOnly.map((c) => c.quote ?? '');
      const standaloneUnclear = analysis.findings.filter(
        (f) =>
          f.label === 'unclear' &&
          f.quote &&
          !confirmedQuotes.some((cq) => cq.includes(f.quote ?? '')),
      );
      const briefText = entries.map((e) => e.value).join(' | ');
      for (const u of standaloneUnclear) {
        expect(briefText).not.toContain(u.quote);
      }
    }
  });

  it('never converts relative dates, uncurrencied amounts, or vague nouns into normalized facts', () => {
    const a1 = analyze('Need a shop by Friday for 15k');
    expect(a1.brief.deliverables.value).toContain('Need a shop');
    expect(a1.brief.deliverables.value).not.toContain('e-commerce');
    expect(a1.brief.dates.value).toBe('by Friday');
    expect(a1.brief.constraints.value).toBe(TO_BE_CONFIRMED);
    expect(a1.findings.some((f) => f.label === 'unclear' && f.quote === '15k')).toBe(true);
  });

  it('analyzes a 5,000-character request in under 100 ms', () => {
    const unit = 'Build a modern website in React with login, search, and cart by Friday for ₹25,000. ';
    const longInput = unit.repeat(Math.ceil(5000 / unit.length)).slice(0, 5000);
    expect(longInput.length).toBe(5000);

    const t0 = performance.now();
    const res = analyze(longInput);
    const elapsed = performance.now() - t0;

    expect(elapsed).toBeLessThan(100);
    expect(res.truncated).toBe(false);
    expect(res.findings.length).toBeGreaterThan(0);
  });
});
