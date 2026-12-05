# BriefReady — The Evidence Desk

> **Know what the client actually said.**  
> Paste one messy WhatsApp chat, email, or brief snippet. BriefReady separates **Confirmed** quotes from **Unclear** wording and **Missing** decisions entirely in your browser — never inventing a requirement.

- **Live App:** https://immortal-codeastra-hackathon.vercel.app
- **Public Repository:** https://github.com/rnithish18/IMMORTAL_codeastra-hackathon-
- **Event:** CodeAstra India 2026 (WeCodeCoders) — Round 2 Build
- **Team:** IMMORTAL — Nithish Ravi (Team Leader)

---

## What It Does

BriefReady is a deterministic, rule-based, zero-backend single-page application that turns raw client requests into traceable project scoping documents:

1. **Confirmed** (green + check icon): explicitly stated scope, features, dates, budgets with currency, platforms, quantities, exclusions, or responsibilities — locked to exact UTF-16 character offsets (`input.slice(start, end) === quote`).
2. **Unclear** (amber + wavy underline): vague adjectives, urgency words without bounds (`"quickly"`, `"ASAP"`), uncurrencied numbers (`"15k"`), or approximations (`"around 15k"`).
3. **Missing** (rose + dashed circle): unsettled project decisions (page count, deadline, budget, content owner, definition of done, hosting, revisions, approver, etc.) that carry **no quote** and render as explicit `To be confirmed` gap slots.

---

## Six Non-Negotiable Invariants

1. **Exact-offset quote lock:** Every `confirmed` and `unclear` finding has `quote`, `start`, and `end` where `input.slice(start, end) === quote` verbatim.
2. **Missing items have no quote:** Missing decisions never carry fabricated quotes and never render as settled facts.
3. **Confirmed-only brief generation:** The brief generator reads exclusively from findings labelled `confirmed`; unresolved fields strictly equal `To be confirmed`.
4. **No silent conversions:** Relative dates (`"by Friday"`), uncurrencied numbers (`"15k"`), and client terms (`"a shop"`) are preserved verbatim without guessing calendar dates, currencies, or normalized categories.
5. **Plain-text XSS safety:** Pasted user input is rendered strictly as React text nodes (zero `dangerouslySetInnerHTML`).
6. **100% browser-only & offline:** No backend, no database, no analytics, and self-hosted `@fontsource` fonts with zero external requests reading user input.

---

## Run Locally & Run Tests

```bash
npm install
npm run dev
```

Run verification checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Architecture Overview

```text
src/
  engine/
    types.ts           # Finding, Label, Category, Analysis & Round 3 source extension point
    normalize.ts       # Offset-preserving normalizer (5,000-char cap + UTF-16 indexMap)
    sentences.ts       # Chat, bullet, emoji, ellipsis & Indian-English segment splitter
    detectors/         # deliverables, features, approximations, constraints, dates, responsibilities, vague
    missing.ts         # 14-point missing-decision checklist with content sub-aspect granularity
    analyze.ts         # Pure orchestrator (dedupes same-label overlaps, enforces Invariant 1)
    brief.ts           # Confirmed-only brief & checklist builder
    questions.ts       # Merged, quote-citing, P1->P2->P3 client question generator
    export.ts          # Markdown & plain-text serializers
    samples.ts         # 6 built-in realistic sample requests
  ui/
    App.tsx            # Evidence Desk workspace
    components/        # ErrorBoundary, InputPanel, OriginalPane, ReviewTable, Legend, ExplainerModal, etc.
  tests/
    engine/            # Detector, invariant, golden/bakery, robustness & export suites
    ui/                # React Testing Library + axe-core accessibility tests
```

---

## Tech Stack & Dependency Licenses

| Package | Role | License |
|---|---|---|
| `react`, `react-dom` (`^18.3.1`) | UI runtime | MIT |
| `vite` (`^6.3.5`), `@vitejs/plugin-react` | Bundler & dev server | MIT |
| `typescript` (`^5.8.3`) | Strict static typing | Apache-2.0 |
| `tailwindcss`, `postcss`, `autoprefixer` | Utility CSS & theme tokens | MIT |
| `lucide-react` | 1.5px consistent iconography | ISC |
| `framer-motion` | Reduced-motion-safe UI motion | MIT |
| `cmdk` | Keyboard command palette | MIT |
| `@fontsource/fraunces`, `@fontsource/inter`, `@fontsource/jetbrains-mono` | Self-hosted fonts (zero external requests) | SIL OFL 1.1 / MIT |
| `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom` | Unit & UI test suite | MIT |
| `axe-core`, `@playwright/test` | Automated accessibility & browser E2E checks | MPL-2.0 / Apache-2.0 |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-*` | Static analysis & linting | MIT |

---

## Honest Limitations

- **Rule-based deterministic engine:** BriefReady relies on explicit lexicons and patterns, so unusual phrasing, implicit domain slang, or non-English requirements (beyond mixed Tamil/Hindi pass-through safety) will be missed rather than guessed.
- **5,000-character cap:** Inputs longer than 5,000 characters analyze only the first 5,000 characters to guarantee `< 100 ms` responsiveness and exact offset alignment.
- **Screenshots & full Milestone 5/6 polish:** Core Evidence Desk workflow is live; Milestone 5 editable outputs, differentiators, and screenshots are in progress.

---

## Round 3 Roadmap (Designed For, Not Built in Round 2)

1. **Contradiction and conflict detection:** Compare findings within a single request to flag conflicts (for example `"budget 10k"` vs `"around 15k"` or `"in 2 weeks"` vs `"by 31 Dec"`) as `Unclear` items citing both quotes.
2. **Client reply loop:** Paste a client's answers to open questions, match proposed updates with reply citations, and promote items to `Confirmed` only upon explicit user acceptance.
3. **Quote-verified optional AI extraction (opt-in):** Optional bring-your-own-key pass held in memory only behind an explicit consent toggle, rejecting any model finding that fails `input.slice(start, end) === quote`.

---

## Disclosures

- **Template Disclosure:** Initial project scaffolding was generated using the official Vite `react-ts` template (`create-vite`), adapted to React 18 strict TypeScript and Tailwind CSS.
- **AI Assistance Disclosure:** Built with coding and test-generation assistance from **Antigravity** (Google DeepMind agentic coding assistant), which generated the deterministic engine modules, UI components, and automated test suites. Team leader **Nithish Ravi** reviewed, steered, tested, and verified all code, invariants, and live deployments.
