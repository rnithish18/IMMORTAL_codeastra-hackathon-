import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import type { LabeledCase } from './evaluation.test';

/**
 * Unseen 10-request held-out evaluation set.
 * IMPORTANT: Never tune detectors against these cases. Report measured scores honestly as-is.
 */
export const HELDOUT_EVAL_CASES: LabeledCase[] = [
  {
    id: 'held-01-dental-whatsapp',
    style: 'Dental clinic WhatsApp',
    text: 'Hi, need a clinic website with online appointment form and Google Maps link. Will send doctor photos next week. Make it look classy. Budget maybe 20k?',
    expectedConfirmed: ['website', 'appointment', 'photos', 'next week'],
    expectedUnclear: ['classy', 'maybe 20k'],
    expectedMissingTopics: ['pages', 'text owner', 'budget', 'done criteria'],
  },
  {
    id: 'held-02-edtech-portal',
    style: 'Detailed edtech email',
    text: 'Looking to build a course web portal in React with student login, video streaming, quiz dashboard, and PDF certificates. No mobile app needed. Target launch before 28 Dec. Budget is ₹85,000 (50% advance). We have 6 pages: Home, Courses, Player, Dashboard, Pricing, Contact.',
    expectedConfirmed: ['React', 'login', 'dashboard', 'PDF', 'before 28 Dec', '₹85,000', '6 pages'],
    expectedUnclear: [],
    expectedMissingTopics: ['content owner', 'done criteria', 'revisions', 'hosting'],
  },
  {
    id: 'held-03-retail-rush',
    style: 'Terse rushed shop chat',
    text: 'Want an e-commerce store ASAP! Must support UPI payment and order tracking. Keep it super seamless and bug-free!',
    expectedConfirmed: ['e-commerce store', 'UPI', 'order tracking'],
    expectedUnclear: ['ASAP', 'seamless'],
    expectedMissingTopics: ['pages', 'content owner', 'deadline', 'budget', 'done criteria'],
  },
  {
    id: 'held-04-iot-companion',
    style: 'Hardware startup Flutter request',
    text: 'We are shipping a smart home sensor and need a companion mobile app (iOS and Android) built with Flutter. Core workflow: Bluetooth pairing, live alerts, and dark mode. Need it ready within 3 weeks. We handle AWS hosting. Please include 2 rounds of edits.',
    expectedConfirmed: ['mobile app', 'Flutter', 'notifications', 'dark mode', 'within 3 weeks', '2 rounds of edits'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'budget', 'content owner', 'done criteria', 'approver'],
  },
  {
    id: 'held-05-scholarship-formal',
    style: 'Formal NGO email with indirect phrasing',
    text: 'Dear partner, we wish to revitalize our scholarship portal so applicants can upload documents without hassle. Our annual review happens before Pongal, and funding from our trust is capped at INR 60,000. Done when screen-reader checks pass and our director Priya gives approval.',
    expectedConfirmed: ['portal', 'before Pongal', 'INR 60,000'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'content owner', 'revisions', 'hosting'],
  },
  {
    id: 'held-06-salon-dm',
    style: 'Casual Instagram DM',
    text: 'hey can u make a cute booking page for my nail studio in Bengaluru? customers should pick a slot and pay advance. i have logo and insta pics, need by Saturday! budget ~12k',
    expectedConfirmed: ['booking', 'logo', 'by Saturday'],
    expectedUnclear: ['~12k'],
    expectedMissingTopics: ['pages', 'budget', 'done criteria'],
  },
  {
    id: 'held-07-real-estate-bullets',
    style: 'Bullet list broker brief',
    text: 'Need property listing website:\n- Search filters by price & locality\n- Admin panel to add flats\n- WhatsApp chat button\n- Hosting on AWS by us\n- Done within 14 days\n- Max spend $1,500',
    expectedConfirmed: ['website', 'Search', 'Admin panel', 'WhatsApp', 'within 14 days', '$1,500'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'content owner', 'revisions', 'approver'],
  },
  {
    id: 'held-08-ca-advisory',
    style: 'Tax firm corporate email',
    text: 'Require a corporate website for our tax advisory firm on WordPress. Around 8 pages including Services, Team, Calculator, Contact Us. No blog required. Content and tax guides will be written by our partners. Expect clean typography and strong security.',
    expectedConfirmed: ['website', 'WordPress', 'No blog'],
    expectedUnclear: ['Around 8 pages', 'clean'],
    expectedMissingTopics: ['deadline', 'budget', 'done criteria', 'revisions'],
  },
  {
    id: 'held-09-event-ticketing',
    style: 'Event organizer chat',
    text: 'Music night landing page urgent! Ticket booking, Razorpay checkout, FAQ section. Target before New Year! Who writes the event blurb, can you handle copy + design? Quote around 30k INR.',
    expectedConfirmed: ['landing page', 'booking', 'Razorpay', 'checkout', 'before New Year'],
    expectedUnclear: ['urgent', 'around 30k'],
    expectedMissingTopics: ['content owner', 'budget', 'done criteria', 'hosting'],
  },
  {
    id: 'held-10-warehouse-one-liner',
    style: 'Minimal vague one-liner',
    text: 'Need a fast billing dashboard for our warehouse staff, something crisp and intuitive.',
    expectedConfirmed: ['dashboard'],
    expectedUnclear: ['fast', 'intuitive'],
    expectedMissingTopics: ['pages', 'content owner', 'deadline', 'budget', 'done criteria'],
  },
];

describe('10-request blind held-out evaluation & invariants', () => {
  it('enforces invariants cleanly and logs unbiased held-out metrics', () => {
    let totalExpectedConf = 0;
    let totalCaughtConf = 0;
    let totalExpectedUnc = 0;
    let totalCaughtUnc = 0;
    let totalExpectedMiss = 0;
    let totalCaughtMiss = 0;

    const perCase: Array<{
      id: string;
      conf: string;
      unc: string;
      miss: string;
      missedItems: string[];
    }> = [];

    for (const c of HELDOUT_EVAL_CASES) {
      const res = analyze(c.text);

      for (const f of res.findings) {
        if (f.label !== 'missing') {
          expect(c.text.slice(f.start, f.end)).toBe(f.quote);
        }
      }

      const confQuotes = res.findings
        .filter((f) => f.label === 'confirmed')
        .map((f) => (f.quote ?? '').toLowerCase());
      const uncQuotes = res.findings
        .filter((f) => f.label === 'unclear')
        .map((f) => (f.quote ?? '').toLowerCase());
      const missTopics = res.findings
        .filter((f) => f.label === 'missing')
        .map((f) => f.topic.toLowerCase());

      const missed: string[] = [];

      let cc = 0;
      for (const exp of c.expectedConfirmed) {
        totalExpectedConf += 1;
        if (confQuotes.some((q) => q.includes(exp.toLowerCase()))) {
          cc += 1;
          totalCaughtConf += 1;
        } else {
          missed.push(`Confirmed:${exp}`);
        }
      }

      let cu = 0;
      for (const exp of c.expectedUnclear) {
        totalExpectedUnc += 1;
        if (uncQuotes.some((q) => q.includes(exp.toLowerCase()))) {
          cu += 1;
          totalCaughtUnc += 1;
        } else {
          missed.push(`Unclear:${exp}`);
        }
      }

      let cm = 0;
      for (const exp of c.expectedMissingTopics) {
        totalExpectedMiss += 1;
        if (missTopics.some((t) => t === exp.toLowerCase())) {
          cm += 1;
          totalCaughtMiss += 1;
        } else {
          missed.push(`Missing:${exp}`);
        }
      }

      perCase.push({
        id: c.id,
        conf: `${cc}/${c.expectedConfirmed.length}`,
        unc: `${cu}/${c.expectedUnclear.length}`,
        miss: `${cm}/${c.expectedMissingTopics.length}`,
        missedItems: missed,
      });
    }

    console.log(
      'HELDOUT_METRICS_JSON:',
      JSON.stringify({
        confirmed: { caught: totalCaughtConf, expected: totalExpectedConf },
        unclear: { caught: totalCaughtUnc, expected: totalExpectedUnc },
        missing: { caught: totalCaughtMiss, expected: totalExpectedMiss },
        perCase,
      }),
    );

    expect(HELDOUT_EVAL_CASES.length).toBe(10);
  });
});
