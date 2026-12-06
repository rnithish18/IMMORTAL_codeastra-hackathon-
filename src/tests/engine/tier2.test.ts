import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import { TO_BE_CONFIRMED } from '../../engine/brief';
import {
  ACCENT_PRESETS,
  buildConfirmationSheet,
  exportConfirmationSheetHtml,
} from '../../engine/confirmation';
import { SAMPLE_REQUESTS } from '../../engine/samples';

describe('Tier 2.1 Hinglish and Tanglish vague-word support', () => {
  it('1. flags Hinglish urgency words (jaldi, jaldi se, turant, fatafat) with plain-English reasons and exact offsets', () => {
    const input = 'Need website jaldi se, demo turant, launch jaldi aur deployment fatafat.';
    const res = analyze(input);
    const uncQuotes = res.findings.filter((f) => f.label === 'unclear').map((f) => f.quote);

    expect(uncQuotes).toEqual(expect.arrayContaining(['jaldi se', 'turant', 'jaldi', 'fatafat']));
    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input.slice(f.start, f.end)).toBe(f.quote);
        expect(f.reason.length).toBeGreaterThan(10);
      }
    }
  });

  it('2. flags Hinglish vague modifiers (thoda, kuch, simple sa, basic sa, mast, ekdum, kaafi)', () => {
    const input =
      'Website should be simple sa with basic sa menu, mast hero, ekdum clean, thoda animation, kuch extras, kaafi pages.';
    const res = analyze(input);
    const unc = res.findings.filter((f) => f.label === 'unclear');
    const quotes = unc.map((f) => f.quote);

    expect(quotes).toEqual(
      expect.arrayContaining(['simple sa', 'basic sa', 'mast', 'ekdum', 'thoda', 'kuch', 'kaafi']),
    );
    for (const f of unc) {
      expect(input.slice(f.start, f.end)).toBe(f.quote);
    }
  });

  it('3. flags Hinglish comparative phrases (jaise Amazon, waisa hi) without normalizing them', () => {
    const input = 'Build an e-commerce store jaise Amazon, checkout waisa hi chahiye.';
    const res = analyze(input);
    const uncQuotes = res.findings.filter((f) => f.label === 'unclear').map((f) => f.quote);

    expect(uncQuotes).toEqual(expect.arrayContaining(['jaise Amazon', 'waisa hi']));
    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input.slice(f.start, f.end)).toBe(f.quote);
      }
    }
  });

  it('4. captures "cheap and best" and "as soon as possible bro" cleanly as complete verbatim quotes', () => {
    const input = 'Need portfolio website cheap and best, please finish as soon as possible bro.';
    const res = analyze(input);
    const uncQuotes = res.findings.filter((f) => f.label === 'unclear').map((f) => f.quote);

    expect(uncQuotes).toContain('cheap and best');
    expect(uncQuotes).toContain('as soon as possible bro');
    expect(res.brief.dates.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.constraints.value).toBe(TO_BE_CONFIRMED);
  });

  it('5. detects mixed Tanglish wording (seekiram, konjam, romba simple, nalla, vera level, athu mathiri)', () => {
    const input =
      'Website romba simple aah irukanum, design nalla and vera level, Zomato athu mathiri konjam fast-aa seekiram mudichikonga.';
    const res = analyze(input);
    const uncQuotes = res.findings.filter((f) => f.label === 'unclear').map((f) => f.quote);

    expect(uncQuotes).toEqual(
      expect.arrayContaining([
        'romba simple',
        'nalla',
        'vera level',
        'athu mathiri',
        'konjam',
        'seekiram',
      ]),
    );
    for (const f of res.findings) {
      if (f.label !== 'missing') {
        expect(input.slice(f.start, f.end)).toBe(f.quote);
      }
    }
  });

  it('6. never promotes Hinglish/Tanglish urgency or vague phrasing into Confirmed brief values', () => {
    const input =
      'Bhai app bana do jaldi se, ekdum mast design, budget kaafi tight hai around 15k, launch turant chahiye!';
    const res = analyze(input);

    expect(res.brief.dates.isConfirmed).toBe(false);
    expect(res.brief.dates.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.constraints.value).toBe(TO_BE_CONFIRMED);
    expect(res.brief.responsibilities.value).toBe(TO_BE_CONFIRMED);
  });
});

describe('Tier 2.2 Branded confirmation sheet HTML export & 2.4 Sample Gallery', () => {
  it('exports self-contained escaped HTML with ONLY Confirmed quotes and Questions (never Unclear/Missing as facts)', () => {
    const input =
      'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.';
    const res = analyze(input);
    const sheet = buildConfirmationSheet(res.findings, res.questions);

    const html = exportConfirmationSheetHtml(sheet, {
      yourName: 'Studio <script>alert(1)</script>',
      tagline: 'Honest scoping',
      clientName: 'Asha Bakery',
      projectName: 'Bakery Store v1',
      accentId: ACCENT_PRESETS[2]!.id,
    });

    // Self-contained: zero external links or scripts
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Bakery Store v1');
    expect(html).toContain(ACCENT_PRESETS[2]!.hex);

    // Section 1 ("What we understood") must contain Confirmed quotes and NEVER Unclear ("around 15k", "modern")
    const sec1Start = html.indexOf('1. What we understood');
    const sec2Start = html.indexOf('2. Decisions we need from you');
    const sec1 = html.slice(sec1Start, sec2Start);

    expect(sec1).toContain('Build a modern website');
    expect(sec1).toContain('online ordering option');
    expect(sec1).toContain('I will send the photos');
    expect(sec1).not.toContain('around 15k');
    expect(sec1).not.toContain('"quickly"');
    expect(sec1).not.toContain('No deadline stated');
  });

  it('ships 8 realistic Sample Gallery entries each with non-empty whatToNotice hints', () => {
    expect(SAMPLE_REQUESTS.length).toBe(8);
    for (const sample of SAMPLE_REQUESTS) {
      expect(sample.whatToNotice.trim().length).toBeGreaterThan(15);
      expect(sample.text.trim().length).toBeGreaterThan(10);
    }
  });
});
