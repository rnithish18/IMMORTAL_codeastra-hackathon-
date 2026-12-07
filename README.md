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
- [`docs/EVALUATION.md`](docs/EVALUATION.md) — Tuning-set benchmark (`77/77` Confirmed, `37/37` Unclear, `62/62` Missing) + untuned 10-case blind held-out set (`34/41` Confirmed, `9/11` Unclear, `41/42` Missing)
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
    confirmation.ts    # Printable client confirmation sheet, branding & self-contained HTML exporter
    export.ts          # Full brief/checklist/questions Markdown & plain-text serializers
    samples.ts         # 8 built-in realistic sample gallery requests with "Notice:" hints
    explain.ts         # Plain-text rule explainability ("Why this?" detector, ruleId, cues)
    overrides.ts       # Human-in-the-loop "Teach the desk" overrides preserving all invariants
    workspaceBundle.ts # Lazy-loaded workspace analysis & export bundle facade
  ui/
    App.tsx            # Root workspace controller, URL/theme/comfort/PWA state, privacy monitor, lazy chunking
    utils/             # clipboard.ts, customDictionary.ts ("My words"), privacyMonitor.ts
    components/        # WorkspaceView, OriginalPane (Fog/Fact, Marginalia, Minimap, Teach selection),
                       # ReviewTable (Why this, Demote/Dismiss/Undo), WhyThisPopover, MyWordsModal,
                       # EvidenceThreads, ClarityMeter, BriefEditor (Compare slider, Undo/Redo, Ready-to-send),
                       # ChecklistEditor, QuestionsPanel, RequirementCards, ReadinessRadar, Toast,
                       # ConfirmationSheet, InputPanel (Sample Gallery, Try golden), CommandPalette, ExplainerModal
  tests/
    engine/            # Detector, invariant, golden/bakery, differentiators, 15-case tuning + 10-case held-out, Tier 2 Hinglish/Tanglish & HTML export, robustness & export suites
    ui/                # React Testing Library + jsdom accessibility, Tier 1, Tier 2, Tier 3 & workflow suites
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
| `cmdk` | Keyboard command palette (lazy-loaded) | MIT |
| `@fontsource/fraunces`, `@fontsource/inter`, `@fontsource/jetbrains-mono` | Self-hosted fonts trimmed to 3 `.woff2` files (`swap`) | SIL OFL 1.1 / MIT |
| `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom` | Unit & UI test suite | MIT |
| `axe-core`, `@playwright/test` | Automated accessibility & browser E2E checks | MPL-2.0 / Apache-2.0 |
| `vite-plugin-pwa` | Offline manifest & prompt-update Service Worker (`static client-side app`) | MIT |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-*` | Static analysis & linting | MIT |

---

## Honest Limitations

- **Rule-based deterministic engine & partial Hinglish/Tanglish support:** BriefReady relies on explicit lexicons and patterns (`77/77` Confirmed, `37/37` Unclear, `62/62` Missing on the 15-case tuning set; **`34/41` `82.9%` Confirmed, `9/11` `81.8%` Unclear, `41/42` `97.6%` Missing** on the untuned 10-case blind held-out set). Hinglish/Tanglish support covers curated mixed phrases (`jaldi`, `turant`, `simple sa`, `jaise <ref>`, `cheap and best`, `seekiram`, `konjam`, etc.) and is partial/rule-based; unseen idioms, spelled-out currencies, or novel verbs are missed rather than guessed. See [`docs/EVALUATION.md`](docs/EVALUATION.md).
- **Static client-side PWA:** BriefReady installs and runs offline via a prompt-update Service Worker, but remains a 100% static client-side application with no backend sync or database.
- **5,000-character cap:** Inputs longer than 5,000 characters analyze only the first 5,000 characters to guarantee `< 100 ms` responsiveness and exact offset alignment.
- **External user testing & mobile CPU budget:** Five external human feedback sessions have not yet been collected and are left unfilled in [`docs/USER-TESTING.md`](docs/USER-TESTING.md). Lighthouse scores **100** Accessibility, **100** Best Practices, **100** SEO on both Desktop & Mobile, with **79–85** Desktop Performance (`0.2–0.3 s` FCP/LCP, `330–470 ms` TBT) and **69–74** Mobile Performance (`0.8–0.9 s` FCP/LCP, `0.013` CLS, `1,470–6,300 ms` synthetic 4x-throttled TBT). Initial landing JS is `205.63 kB` (`63.44 kB` gzip) with 3 `.woff2` font files.

---

## Round 3 Roadmap (Designed For, Not Built in Round 2)

1. **Contradiction and conflict detection:** Compare findings within a single request to flag conflicts (for example `"budget 10k"` vs `"around 15k"` or `"in 2 weeks"` vs `"by 31 Dec"`) as `Unclear` items citing both quotes.
2. **Client reply loop:** Paste a client's answers to open questions, match proposed updates with reply citations, and promote items to `Confirmed` only upon explicit user acceptance.
3. **Quote-verified optional AI extraction (opt-in):** Optional bring-your-own-key pass held in memory only behind an explicit consent toggle, rejecting any model finding that fails `input.slice(start, end) === quote`.

---

## Disclosures

- **Template Disclosure:** Initial project scaffolding was generated using the official Vite `react-ts` template (`create-vite`), adapted to React 18 strict TypeScript and Tailwind CSS.
- **AI Assistance Disclosure:** Built with coding and test-generation assistance from **Antigravity** (Google DeepMind agentic coding assistant), which generated the deterministic engine modules, UI components, and automated test suites. Team leader **Nithish Ravi** reviewed, steered, tested, and verified all code, invariants, and live deployments.
