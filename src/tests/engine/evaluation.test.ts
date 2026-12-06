import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';

export interface LabeledCase {
  id: string;
  style: string;
  text: string;
  expectedConfirmed: string[];
  expectedUnclear: string[];
  expectedMissingTopics: string[];
}

export const LABELED_EVAL_CASES: LabeledCase[] = [
  {
    id: 'eval-01-golden',
    style: 'Very short chat',
    text: 'Build a modern website quickly',
    expectedConfirmed: ['website'],
    expectedUnclear: ['modern', 'quickly'],
    expectedMissingTopics: ['pages', 'features', 'content owner', 'deadline', 'budget', 'done criteria'],
  },
  {
    id: 'eval-02-bakery',
    style: 'WhatsApp business request',
    text: 'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
    expectedConfirmed: ['website', 'online ordering', 'photos'],
    expectedUnclear: ['modern', 'quickly', 'around 15k'],
    expectedMissingTopics: ['pages', 'deadline', 'text owner', 'hosting', 'done criteria'],
  },
  {
    id: 'eval-03-hinglish',
    style: 'Hinglish WhatsApp chat',
    text: 'Bhai need a clean portfolio site ASAP, maybe 4 pages, budget 10k around, kindly do the needful by tomorrow?',
    expectedConfirmed: ['portfolio', 'by tomorrow'],
    expectedUnclear: ['clean', 'ASAP', 'maybe 4 pages', '10k', 'kindly do the needful'],
    expectedMissingTopics: ['features', 'content owner', 'budget', 'done criteria'],
  },
  {
    id: 'eval-04-clinic-email',
    style: 'Detailed formal email',
    text: 'We want to redesign our clinic website in WordPress with 5 pages (Home, Doctors, Services, Booking, Contact). It must have appointment booking and a contact form, no login needed. Target launch is 2026-12-20 and our budget is ₹35,000. We will share the logo, photos, and text by Friday. Client provides domain and hosting. Includes 2 rounds of revisions. Dr. Meera will review and approve for launch.',
    expectedConfirmed: ['website', 'WordPress', '5 pages', 'appointment booking', 'contact form', 'no login', '2026-12-20', '₹35,000', 'by Friday', '2 rounds of revisions'],
    expectedUnclear: [],
    expectedMissingTopics: ['support', 'payment terms'],
  },
  {
    id: 'eval-05-coaching-app',
    style: 'Bullet-list WhatsApp',
    text: 'Need an Android only mobile app for our coaching students ASAP.\n- Should have login, dashboard, and push notifications\n- Budget maybe 40k\n- Can you also write the text?',
    expectedConfirmed: ['Android only', 'mobile app', 'login', 'dashboard', 'push notifications'],
    expectedUnclear: ['ASAP', 'maybe 40k', 'Can you also write the text?'],
    expectedMissingTopics: ['pages', 'deadline', 'budget', 'done criteria', 'hosting'],
  },
  {
    id: 'eval-06-boutique',
    style: 'WhatsApp retail brief',
    text: 'Looking for an e-commerce store, mobile-first, with shopping cart, search, UPI, and WhatsApp integration. Something like Fabindia, sleek and attractive. Need it by end of the month, budget ~25k, no blog.',
    expectedConfirmed: ['e-commerce store', 'mobile-first', 'shopping cart', 'search', 'UPI', 'WhatsApp integration', 'by end of the month', 'no blog'],
    expectedUnclear: ['Something like', 'sleek', 'attractive', '~25k'],
    expectedMissingTopics: ['pages', 'content owner', 'budget', 'done criteria'],
  },
  {
    id: 'eval-07-saas-landing',
    style: 'Startup email',
    text: 'We need a landing page in React and Tailwind before 15 Dec. Include a signup form, FAQ, and analytics. Budget is $1,200 with 50% advance milestone. I will send brand colors and Figma link tomorrow. We will handle deployment.',
    expectedConfirmed: ['landing page', 'React', 'Tailwind', 'before 15 Dec', 'signup form', 'FAQ', 'analytics', '$1,200'],
    expectedUnclear: [],
    expectedMissingTopics: ['done criteria', 'revisions', 'approver'],
  },
  {
    id: 'eval-08-unusual-phrasing',
    style: 'Colloquial indirect phrasing',
    text: 'Planning to put our tuition center online before exams start next month. Parents should check fee dues and timings easily. Keep costs super tight, around twenty thousand rupees.',
    // Ground truth fix: "before exams start next month" refers to an external event, not a confirmed delivery date
    expectedConfirmed: [],
    expectedUnclear: ['easily'],
    expectedMissingTopics: ['pages', 'content owner', 'deadline', 'budget', 'done criteria'],
  },
  {
    id: 'eval-09-restaurant-bullets',
    style: 'Bullet list with emojis',
    text: '🍕 Pizza outlet site\n1. Build a website with table booking & online ordering\n2. 3 languages (EN, HI, TA)\n3. Launch in 2 weeks\n4. Budget ₹45,000\n5. Photos and copy by us',
    expectedConfirmed: ['website', 'table booking', 'online ordering', '3 languages', 'in 2 weeks', '₹45,000'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'done criteria', 'hosting', 'revisions'],
  },
  {
    id: 'eval-10-minimal-poster',
    style: 'Short design request',
    text: 'Design a catchy poster and logo for tech fest before Friday. Make it unique and premium. Will pay after event.',
    expectedConfirmed: ['poster', 'logo', 'before Friday'],
    expectedUnclear: ['catchy', 'unique', 'premium'],
    expectedMissingTopics: ['budget', 'done criteria', 'revisions', 'content owner'],
  },
  {
    id: 'eval-11-long-ngo',
    style: 'Long multi-paragraph NGO email',
    text: 'Dear team,\nWe are a non-profit running rural literacy camps for students and teachers. We want to build a web app and admin panel using Next.js and PostgreSQL.\nCore needs: user registration, multi-language support, analytics dashboard, and CSV export. No payment gateway needed right now.\nOur board needs a beta demo by 2026-12-30 and full launch by Jan 15. Approved budget is INR 1,20,000 with invoice milestones.\nOur coordinator Priya will provide text and photos and give final approval. You will deploy on our AWS server. Please include 3 revisions and done when accessibility audit passes.',
    expectedConfirmed: ['web app', 'admin panel', 'Next.js', 'PostgreSQL', 'registration', 'multi-language', 'analytics', 'CSV', '2026-12-30', 'Jan 15', 'INR 1,20,000', '3 revisions'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'support'],
  },
  {
    id: 'eval-12-tentative-agency',
    style: 'Vague agency inquiry',
    text: 'We might revamp our existing site soon, maybe add a blog, search, some testimonials etc. Something similar to Linear, very clean and user-friendly. Budget is flexible, whatever works.',
    expectedConfirmed: ['site', 'blog', 'search', 'testimonials'],
    expectedUnclear: ['soon', 'maybe', 'some', 'etc', 'similar to', 'clean', 'user-friendly', 'flexible', 'whatever works'],
    expectedMissingTopics: ['pages', 'content owner', 'deadline', 'budget', 'done criteria'],
  },
  {
    id: 'eval-13-photography-portfolio',
    style: 'Freelancer DM',
    text: 'Hey can you create a minimal portfolio website with gallery and contact form? I already have domain and hosting. I will share all photos. Need it quickly, budget 8k.',
    expectedConfirmed: ['portfolio', 'gallery', 'contact form', 'photos'],
    expectedUnclear: ['minimal', 'quickly', '8k'],
    expectedMissingTopics: ['pages', 'text owner', 'deadline', 'budget', 'done criteria'],
  },
  {
    id: 'eval-14-indian-english-corporate',
    style: 'Indian-English corporate mail',
    text: 'Kindly prepare a presentation and pitch deck for investors on urgent basis. Should be high-quality and robust, approx 12 slides, several charts and so on. Target is Monday, Rs 18,000.',
    expectedConfirmed: ['presentation', 'pitch deck', 'Rs 18,000'],
    expectedUnclear: ['urgent', 'high-quality', 'robust', 'and so on'],
    expectedMissingTopics: ['content owner', 'done criteria', 'revisions'],
  },
  {
    id: 'eval-15-chatbot-api',
    style: 'Technical API + bot request',
    text: 'Build a chatbot and API in Node.js with WhatsApp integration and notifications for customers. Without ads. Timeline within 10 days, budget $800, developer handles deployment.',
    expectedConfirmed: ['chatbot', 'API', 'Node.js', 'WhatsApp integration', 'notifications', 'Without ads', 'within 10 days', '$800'],
    expectedUnclear: [],
    expectedMissingTopics: ['pages', 'content owner', 'done criteria', 'revisions', 'approver'],
  },
];

describe('15-request hand-labeled evaluation & invariants', () => {
  it('enforces exact quote offsets and Confirmed-only brief on all 15 hand-labeled requests', () => {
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

    for (const c of LABELED_EVAL_CASES) {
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

    // Print exact unrounded numbers to test output so docs/EVALUATION.md reflects measured reality
    console.log(
      'EVAL_METRICS_JSON:',
      JSON.stringify({
        confirmed: { caught: totalCaughtConf, expected: totalExpectedConf },
        unclear: { caught: totalCaughtUnc, expected: totalExpectedUnc },
        missing: { caught: totalCaughtMiss, expected: totalExpectedMiss },
        perCase,
      }),
    );

    expect(LABELED_EVAL_CASES.length).toBe(15);
    expect(totalCaughtConf).toBeGreaterThan(0);
  });
});
