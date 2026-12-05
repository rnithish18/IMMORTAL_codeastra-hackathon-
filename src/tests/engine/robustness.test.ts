import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import { MAX_INPUT_CHARS } from '../../engine/normalize';

describe('engine robustness on hostile and edge inputs', () => {
  it('handles empty and whitespace-only inputs without throwing', () => {
    for (const empty of ['', '   ', '\n\t\r\n   ']) {
      const res = analyze(empty);
      expect(res.findings).toEqual([]);
      expect(res.counts.total).toBe(0);
      expect(res.questions).toEqual([]);
      expect(res.brief.deliverables.value).toBe('To be confirmed');
    }
  });

  it('caps 10k-character inputs cleanly at MAX_INPUT_CHARS while keeping exact offsets', () => {
    const chunk = 'Build a modern website quickly with login. ';
    const input10k = chunk.repeat(Math.ceil(10500 / chunk.length));
    expect(input10k.length).toBeGreaterThan(10000);

    const res = analyze(input10k);
    expect(res.truncated).toBe(true);
    expect(res.analyzedLength).toBeLessThanOrEqual(MAX_INPUT_CHARS);
    expect(res.originalLength).toBe(input10k.length);

    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input10k.slice(f.start, f.end)).toBe(f.quote);
      }
    }
  });

  it('handles emoji, Tamil, Hindi, and mixed Indian-English phrasing safely', () => {
    const input =
      'வணக்கம் 🙏 Build a website quickly for our shop. कृपया login और payment जोड़ें। Kindly prepone if possible.';
    const res = analyze(input);

    expect(res.findings.some((f) => f.label === 'confirmed' && f.category === 'deliverable')).toBe(
      true,
    );
    expect(res.findings.some((f) => f.label === 'unclear' && f.quote === 'quickly')).toBe(true);
    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input.slice(f.start, f.end)).toBe(f.quote);
      }
    }
  });

  it('treats HTML/script tags purely as plain text and preserves offsets', () => {
    const input = '<script>alert(1)</script> Build a website with <img src=x onerror=alert(1)> contact form';
    const res = analyze(input);
    expect(res.findings.length).toBeGreaterThan(0);
    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input.slice(f.start, f.end)).toBe(f.quote);
      }
    }
  });

  it('handles repeated words and ALL CAPS inputs deterministically', () => {
    const input = 'BUILD A MODERN MODERN WEBSITE QUICKLY ASAP URGENT';
    const res1 = analyze(input);
    const res2 = analyze(input);

    expect(res1.findings).toEqual(res2.findings);
    expect(res1.findings.some((f) => f.label === 'confirmed' && f.quote === 'BUILD A MODERN MODERN WEBSITE')).toBe(
      true,
    );
    expect(res1.findings.some((f) => f.label === 'unclear' && f.quote === 'QUICKLY')).toBe(true);
    expect(res1.findings.some((f) => f.label === 'unclear' && f.quote === 'ASAP')).toBe(true);
  });
});
