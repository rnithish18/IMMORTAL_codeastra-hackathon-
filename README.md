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

## Visual Desk Previews (Live Build)

| Landing Desk (Light) | Evidence Desk & Threads (Light) |
|---|---|
| ![Landing Desk Light](docs/screenshots/desktop-1440-light-input.png) | ![Evidence Review Light](docs/screenshots/desktop-1440-light-review.png) |

| Evidence Desk (Dark) | Brief with Gap Markers |
|---|---|
| ![Evidence Review Dark](docs/screenshots/desktop-1440-dark-review.png) | ![Brief Editor Light](docs/screenshots/desktop-1440-light-brief.png) |

| Client Questions & Tones | Client Confirmation Sheet |
|---|---|
| ![Questions Panel Light](docs/screenshots/desktop-1440-light-questions.png) | ![Confirmation Sheet Light](docs/screenshots/desktop-1440-light-confirmation.png) |

Mobile (`360px`) and tablet (`768px`) screenshots in both light and dark modes are stored in [`docs/screenshots/`](docs/screenshots/).

---

## Documentation Index

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Engine pipeline, exact UTF-16 offset mapping, nested spans, readiness calculation, and lazy chunking
- [`docs/DESIGN.md`](docs/DESIGN.md) — "The Evidence Desk" palette tokens, typography, multi-cue accessibility, and print sheet
- [`docs/EVALUATION.md`](docs/EVALUATION.md) — Honest 15-request benchmark (`76/78` Confirmed, `36/37` Unclear, `59/62` Missing) and failure breakdown
- [`docs/USER-TESTING.md`](docs/USER-TESTING.md) — Structured human feedback form (status: **Not yet collected**)
- [`docs/SUBMISSION.md`](docs/SUBMISSION.md) — Round 2 submission notes, verification logs, and Round 3 roadmap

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
    lexicons/          # deliverables, features, vague, decisions, feature-decisions JSON lexicons
    missing.ts         # 14-point missing-decision checklist with content sub-aspect granularity
    analyze.ts         # Pure orchestrator (dedupes same-label overlaps, enforces Invariant 1)
    brief.ts           # Confirmed-only brief & checklist builder
    questions.ts       # Merged, quote-citing, P1->P2->P3 client question generator + tone formatters
    requirements.ts    # Requirement DNA cards (REQ/UNC/GAP) + separated feature prompts
    readiness.ts       # 6-area count-based readiness report (no invented risk labels)
    confirmation.ts    # Printable client confirmation sheet + Markdown exporter
    export.ts          # Full brief/checklist/questions Markdown & plain-text serializers
    samples.ts         # 6 built-in realistic sample requests
  ui/
    App.tsx            # Root workspace controller, URL/theme state, lazy chunk orchestration
    components/        # WorkspaceView, OriginalPane, ReviewTable, EvidenceThreads, ClarityMeter,
                       # BriefEditor, ChecklistEditor, QuestionsPanel, RequirementCards, ReadinessRadar,
                       # ConfirmationSheet, InputPanel, CommandPalette, ExplainerModal, ShortcutsDialog
  tests/
    engine/            # Detector, invariant, golden/bakery, differentiators, 15-case eval, robustness & export suites
    ui/                # React Testing Library + jsdom accessibility & workflow suites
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

- **Rule-based deterministic engine:** BriefReady relies on explicit lexicons and patterns (`76/78` Confirmed `97.4%`, `36/37` Unclear `97.3%`, `59/62` Missing `95.2%` on our 15-case hand-labeled suite), so unusual indirect phrasing, spelled-out currency amounts, or non-English requirements (beyond mixed Tamil/Hindi pass-through safety) are missed rather than guessed. All 6 misses are documented in [`docs/EVALUATION.md`](docs/EVALUATION.md).
- **5,000-character cap:** Inputs longer than 5,000 characters analyze only the first 5,000 characters to guarantee `< 100 ms` responsiveness and exact offset alignment.
- **External user testing & mobile CPU budget:** Five external human feedback sessions have not yet been collected and are left unfilled in [`docs/USER-TESTING.md`](docs/USER-TESTING.md). Initial page performance scores **100** on Desktop Lighthouse and **83** on 4x-throttled Mobile Lighthouse (`1.4 s` LCP, `100` Accessibility, `100` Best Practices).

---

## Round 3 Roadmap (Designed For, Not Built in Round 2)

1. **Contradiction and conflict detection:** Compare findings within a single request to flag conflicts (for example `"budget 10k"` vs `"around 15k"` or `"in 2 weeks"` vs `"by 31 Dec"`) as `Unclear` items citing both quotes.
2. **Client reply loop:** Paste a client's answers to open questions, match proposed updates with reply citations, and promote items to `Confirmed` only upon explicit user acceptance.
3. **Quote-verified optional AI extraction (opt-in):** Optional bring-your-own-key pass held in memory only behind an explicit consent toggle, rejecting any model finding that fails `input.slice(start, end) === quote`.

---

## Disclosures

- **Template Disclosure:** Initial project scaffolding was generated using the official Vite `react-ts` template (`create-vite`), adapted to React 18 strict TypeScript and Tailwind CSS.
- **AI Assistance Disclosure:** Built with coding and test-generation assistance from **Antigravity** (Google DeepMind agentic coding assistant), which generated the deterministic engine modules, UI components, and automated test suites. Team leader **Nithish Ravi** reviewed, steered, tested, and verified all code, invariants, and live deployments.
