import type { SampleRequest } from './types';

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'golden-vague',
    title: 'Vague website request',
    chipLabel: 'Vague website request',
    channel: 'Chat',
    text: 'Build a modern website quickly',
  },
  {
    id: 'bakery-ordering',
    title: 'Bakery ordering site',
    chipLabel: 'Bakery ordering site',
    channel: 'WhatsApp',
    text: 'Build a modern website quickly for my bakery. It should have an online ordering option. I will send the photos. Budget is around 15k.',
  },
  {
    id: 'app-no-deadline',
    title: 'App with no deadline',
    chipLabel: 'App with no deadline',
    channel: 'WhatsApp',
    text: [
      'Hi! Need an Android only mobile app for our coaching students ASAP.',
      '- Should have login, quiz dashboard, and push notifications',
      '- Design should be clean, user-friendly, and fast',
      '- Budget maybe 40k, will finalize after demo',
      '- Can you also write the text? Kindly do the needful',
    ].join('\n'),
  },
  {
    id: 'clinic-email',
    title: 'Well-scoped clinic booking site',
    chipLabel: 'Clinic booking site',
    channel: 'Email',
    text: [
      'Hi team,',
      'We want to redesign our clinic website in WordPress with 5 pages (Home, Doctors, Services, Booking, Contact).',
      'It must have appointment booking and a contact form, no login needed.',
      'Target launch is 2026-12-20 and our budget is ₹35,000.',
      'We will share the logo, photos, and text by Friday. Client provides domain and hosting.',
      'Includes 2 rounds of revisions. Dr. Meera will review and approve for launch.',
    ].join('\n'),
  },
  {
    id: 'boutique-store',
    title: 'Boutique store request',
    chipLabel: 'Boutique e-commerce',
    channel: 'WhatsApp',
    text: [
      'Hey, looking for an e-commerce store for customers (mobile-first).',
      'Must include shopping cart, search, UPI payment, and WhatsApp integration.',
      'Something like Fabindia, sleek and attractive.',
      'Need it by end of the month, budget ~25k, no blog required.',
    ].join('\n'),
  },
  {
    id: 'saas-landing',
    title: 'SaaS landing page brief',
    chipLabel: 'SaaS landing page',
    channel: 'Email',
    text: [
      'We need a landing page in React and Tailwind before 15 Dec.',
      'Include a signup form, pricing section, FAQ, and analytics.',
      'Budget is $1,200 with 50% advance milestone.',
      'I will send brand colors and Figma link tomorrow. We will handle Vercel deployment.',
    ].join('\n'),
  },
];
