import { describe, expect, it } from 'vitest';
import { normalizeInput } from '../../engine/normalize';
import { splitSegments } from '../../engine/sentences';
import { detectApproximations } from '../../engine/detectors/approximations';
import { detectConstraints } from '../../engine/detectors/constraints';
import { detectDates } from '../../engine/detectors/dates';
import { detectDeliverables } from '../../engine/detectors/deliverables';
import { detectFeatures } from '../../engine/detectors/features';
import { detectResponsibilities } from '../../engine/detectors/responsibilities';
import { detectVagueTerms } from '../../engine/detectors/vague';
import type { Finding } from '../../engine/types';

function assertOffsetInvariant(rawInput: string, findings: Finding[]) {
  for (const f of findings) {
    if (f.label === 'confirmed' || f.label === 'unclear') {
      expect(f.quote).toBeDefined();
      expect(f.start).toBeTypeOf('number');
      expect(f.end).toBeTypeOf('number');
      expect(rawInput.slice(f.start, f.end)).toBe(f.quote);
    }
  }
}

describe('normalizeInput and splitSegments', () => {
  it('preserves exact raw offsets across CRLF, smart quotes, zero-width chars, and bullets', () => {
    const raw = '1. Build a \u201Cmodern\u201D website\r\n- Need ₹25,000\u200B budget\r\n• Launch by Friday...';
    const { normalized, truncated } = normalizeInput(raw);
    expect(truncated).toBe(false);

    const segments = splitSegments(normalized);
    expect(segments.length).toBe(3);
    for (const seg of segments) {
      expect(raw.slice(seg.start, seg.end)).toBe(seg.text);
    }
    expect(segments[0]?.text).toBe('Build a \u201Cmodern\u201D website');
    expect(segments[1]?.text).toBe('Need ₹25,000\u200B budget');
    expect(segments[2]?.text).toBe('Launch by Friday');
  });

  it('caps inputs longer than 5,000 characters without splitting surrogate pairs', () => {
    const raw = 'a'.repeat(4999) + '🚀' + 'b'.repeat(100);
    const res = normalizeInput(raw);
    expect(res.truncated).toBe(true);
    expect(res.analyzedLength).toBe(4999);
    expect(res.originalLength).toBe(raw.length);
  });
});

describe('rule detectors', () => {
  it('detects deliverables verbatim without normalizing client terms', () => {
    const raw = 'I want a shop and a mobile app. Build a modern web app. Do not build a blog.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const findings = detectDeliverables(normalized, segments);
    assertOffsetInvariant(raw, findings);

    const quotes = findings.map((f) => f.quote);
    expect(quotes).toContain('want a shop');
    expect(quotes).toContain('mobile app');
    expect(quotes).toContain('Build a modern web app');
    expect(quotes).not.toContain('build a blog');
  });

  it('detects features and skips negated features', () => {
    const raw = 'It should have an online ordering option. Include search and gallery. No login needed.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const findings = detectFeatures(normalized, segments, []);
    assertOffsetInvariant(raw, findings);

    const quotes = findings.map((f) => f.quote);
    expect(quotes).toContain('should have an online ordering option');
    expect(quotes).toContain('search');
    expect(quotes).toContain('gallery');
    expect(quotes.some((q) => q?.toLowerCase().includes('login'))).toBe(false);
  });

  it('distinguishes confirmed budgets from uncurrencied or approximate ones', () => {
    const raw = 'Phase 1 budget is ₹25,000. Phase 2 is around 15k. Also maybe 10k. Max users 100.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const approx = detectApproximations(normalized, segments);
    const approxRawSpans = approx.findings
      .filter((f): f is typeof f & { start: number; end: number } => f.start !== undefined && f.end !== undefined)
      .map((f) => ({ start: f.start, end: f.end }));
    const constraints = detectConstraints(normalized, segments, approxRawSpans);
    const all = [...approx.findings, ...constraints];
    assertOffsetInvariant(raw, all);

    const confirmedBudget = all.find((f) => f.label === 'confirmed' && f.topic === 'budget');
    expect(confirmedBudget?.quote).toBe('₹25,000');

    const unclearQuotes = all.filter((f) => f.label === 'unclear').map((f) => f.quote);
    expect(unclearQuotes).toContain('around 15k');
    expect(unclearQuotes).toContain('maybe 10k');
    expect(all.some((f) => f.quote?.includes('rs 100'))).toBe(false);
  });

  it('detects platforms, quantities, and exclusions', () => {
    const raw = 'Build in WordPress with 5 pages and 2 languages. No login and without ads.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const constraints = detectConstraints(normalized, segments, []);
    assertOffsetInvariant(raw, constraints);

    const quotes = constraints.map((f) => f.quote);
    expect(quotes).toContain('in WordPress');
    expect(quotes).toContain('5 pages');
    expect(quotes).toContain('2 languages');
    expect(quotes).toContain('No login');
    expect(quotes).toContain('without ads');
  });

  it('keeps absolute and relative-anchored dates verbatim and flags urgency words as unclear', () => {
    const raw = 'Demo by Friday, full launch 2026-12-15 or 15 Dec. Need logo ASAP and copy quickly. 24/7 support.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const dates = detectDates(normalized, segments, []);
    assertOffsetInvariant(raw, dates);

    const confirmed = dates.filter((f) => f.label === 'confirmed').map((f) => f.quote);
    const unclear = dates.filter((f) => f.label === 'unclear').map((f) => f.quote);

    expect(confirmed).toEqual(expect.arrayContaining(['by Friday', '2026-12-15', '15 Dec']));
    expect(confirmed).not.toContain('24/7');
    expect(unclear).toEqual(expect.arrayContaining(['ASAP', 'quickly']));
  });

  it('extracts responsibilities and separates declarative from questions', () => {
    const raw = 'I will send the photos. Can you also write the text? Client provides logo.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const resp = detectResponsibilities(normalized, segments);
    assertOffsetInvariant(raw, resp);

    expect(resp.find((f) => f.quote === 'I will send the photos')?.label).toBe('confirmed');
    expect(resp.find((f) => f.quote === 'I will send the photos')?.aspect).toBe('photos');
    expect(resp.find((f) => f.quote === 'Can you also write the text?')?.label).toBe('unclear');
    expect(resp.find((f) => f.quote === 'Client provides logo')?.label).toBe('confirmed');
  });

  it('flags vague terms while avoiding greeting and fast-food false positives', () => {
    const raw = 'Good morning! Build a modern website for a fast food shop. Best regards, Raj.';
    const { normalized } = normalizeInput(raw);
    const segments = splitSegments(normalized);
    const vague = detectVagueTerms(normalized, segments, []);
    assertOffsetInvariant(raw, vague);

    const quotes = vague.map((f) => f.quote);
    expect(quotes).toContain('modern');
    expect(quotes).not.toContain('Good');
    expect(quotes).not.toContain('Best');
    expect(quotes).not.toContain('fast');
  });
});
