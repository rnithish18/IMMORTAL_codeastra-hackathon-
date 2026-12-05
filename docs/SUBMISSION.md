# BriefReady — Round 2 Submission Report (CodeAstra India 2026)

- **Live Deployed App:** https://immortal-codeastra-hackathon.vercel.app
- **Public GitHub Repository:** https://github.com/rnithish18/IMMORTAL_codeastra-hackathon-
- **Team:** IMMORTAL — Nithish Ravi (Team Leader)
- **Window:** CodeAstra India 2026 Round 2 (Sat 5 Dec 2026 – Tue 8 Dec 2026)

---

## 1. Completed Features (Verified Working End-to-End)

- **Browser-Only Deterministic Analysis Engine (`src/engine/`):**
  - Offset-preserving input normalizer (`MAX_INPUT_CHARS = 5000`, surrogate-pair boundary guard, UTF-16 `indexMap` mapping across CRLF, curly quotes, en/em dashes, NBSP, and zero-width characters) guaranteeing `input.slice(start, end) === quote` verbatim on every quoted finding.
  - Chat, bullet, numbered-list, ellipsis, emoji, and unpunctuated fragment splitter (`sentences.ts`).
  - Seven rule-based detectors (`deliverables`, `features`, `approximations`, `constraints`, `dates`, `responsibilities`, `vague`) with nested cross-label preservation (for example flagging `"modern"` inside `"Build a modern website"`).
  - 14-point unsettled decision detector (`missing.ts`) with granular content-ownership tracking (`photos owner` vs `text owner` checked independently so partial ownership is not silently hidden).
  - `Confirmed`-only brief & checklist generators (`brief.ts`) where unresolved fields strictly render `To be confirmed`, plus merged, quote-citing `P1 -> P2 -> P3` question generation (`questions.ts`).
  - **15-Case Hand-Labeled Evaluation (`docs/EVALUATION.md`):** `76/78` Confirmed (`97.4%`), `36/37` Unclear (`97.3%`), `59/62` Missing (`95.2%`), and `100%` offset invariant compliance.
- **The Evidence Desk UI & Interactive Differentiators (`src/ui/`):**
  - Root landing view (`EmptyState`, inline document schematic SVG, 6 sample requests, `0 / 5,000 chars` counter, inline empty-submit validation cleared on typing).
  - Two-column desktop / accordion mobile Evidence Desk (`OriginalPane` with plain-text boundary-split nested `<mark>` highlights, paper-margin Gap badge, inline `Edit original` re-run, and desktop `EvidenceThreads` SVG connectors).
  - `ReviewTable` (label filters, click/hover trace highlight, `@start-end` offset chips), `ClarityMeter` (`X of Y points settled` strictly from counts), and `ReadinessRadar` (6-area hexagon SVG + topic breakdown bars + transparent `"How this is calculated"` panel; zero invented risk ratings).
  - Editable `BriefEditor` (dashed hatched **Gap Markers** solidifying when manually overridden, per-field Reset, manual edit badge), `ChecklistEditor` (tick/edit/add/remove + separate `"Needs client answer"` group), and `QuestionsPanel` (8-card cap + `"Show all"`, `"Mark as asked"`, `"Jump to quote"`, editable text, `WhatsApp` / `Email` / `Formal` tones, sticky focusable preview).
  - **Requirement DNA (`RequirementCards.tsx`):** `REQ-XX` / `UNC-XX` / `GAP-XX` cards with manual approval tracking and clearly separated feature/deliverable prompts (*"Common decisions for this kind of feature. Not stated by the client."*) with one-click `"Add as question"`.
  - **Client Confirmation Sheet (`ConfirmationSheet.tsx`):** Printable client confirmation sheet containing **Confirmed** quotes only, open questions, sign-off block, Markdown export, and non-binding draft disclaimer.
  - React `ErrorBoundary`, light/dark theme persistence, reduced-motion reveal option, `cmdk` Command Palette (`Ctrl/Cmd+K`), `?` Keyboard Shortcuts modal, dirty-state discard confirmation modal, Markdown/`.txt`/Print exports, and responsive zero-overflow layout (`360px`, `768px`, `1440px`).

---

## 2. Technology and Implementation Details

- **Frontend Stack:** Vite `^6.3.5`, React `^18.3.1`, TypeScript `^5.8.3` (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, `noUncheckedIndexedAccess: true`, `@typescript-eslint/no-explicit-any: error`), Tailwind CSS `^3.4.17`, `lucide-react`, `cmdk`, and self-hosted `@fontsource` fonts (`Fraunces`, `Inter`, `JetBrains Mono`) so zero third-party network requests occur.
- **Verification Stack:** Vitest `^3.1.2`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `axe-core` (automated accessibility checks both in unit tests and real Chromium), Playwright, and Google Lighthouse.
- **Hardest Technical Problems Solved:**
  1. **Exact UTF-16 Offset Invariant Across Messy Text:** Normalizing CRLF, smart punctuation, zero-width characters, and capped inputs while retaining verbatim slice equality required building an explicit `indexMap` from normalized offsets back to raw UTF-16 indices plus a surrogate-pair boundary guard at 5,000 chars.
  2. **Overlapping & Nested Evidence Rendering Without `dangerouslySetInnerHTML`:** Sentences like `"Build a modern website"` contain an explicit `Confirmed` deliverable span enveloping an inner `Unclear` adjective span (`"modern"`). `OriginalPane` splits slices strictly at sorted finding boundaries and renders plain React `<mark>`/text nodes, guaranteeing XSS immunity.
  3. **Bundle & Runtime Performance:** Precompiling combined vague-phrase regexes keeps full analysis `< 100 ms` on 5,000 characters, while dynamic lazy chunking of `WorkspaceView`, `CommandPalette`, modals, and `analyze()` reduces the initial landing JS payload to `220.30 kB` raw (`68.51 kB` gzip).

---

## 3. Changes from Round 1 Plan & Why

1. **Vercel Hosting with GitHub Actions CI (instead of GitHub Pages):** GitHub Pages repository enablement stayed disabled (`has_pages: False`) during Round 2 setup, causing `actions/deploy-pages` failures. We imported the public repo onto Vercel (`https://immortal-codeastra-hackathon.vercel.app`) with root-relative `VITE_BASE_PATH` default `/` and converted GitHub Actions (`.github/workflows/ci.yml`) into a strict `typecheck` + `lint` + `test` + `build` CI gate.
2. **Added Differentiation Outputs (`RequirementCards`, `ReadinessRadar`, `ConfirmationSheet`, Message Tones):** Added to make the brief usable with clients and to show progress per area without inventing facts. None fabricate requirements or probability/risk grades; all numbers are pure finding/topic counts.
3. **Additional Reliability & Verification Additions:** Added a React `ErrorBoundary`, Chromium `axe-core` contrast/focus audits, Lighthouse performance profiling, lazy workspace splitting, and a deterministic 15-request hand-labeled accuracy suite (`docs/EVALUATION.md`).
4. **Deferred Non-Core Polish:** Skipped multi-step edit undo/redo stacks, saved local history snapshots, and an interactive guided product tour to protect core stability and zero-persistence privacy guarantees ahead of freeze.

---

## 4. Honest Gaps & What Does Not Work Yet

- **Six Known Edge-Case Misses in Rule Detectors (see [`docs/EVALUATION.md`](EVALUATION.md)):**
  - `eval-04-clinic-email`: `"2 rounds of revisions"` missed as a Confirmed constraint quote (`constraints.ts` checks `rounds of changes`), though missing-revisions gap suppression still worked.
  - `eval-07-saas-landing`: `"before 15 Dec"` captured `"15 Dec"` without the leading `"before"` bound preposition.
  - `eval-08-unusual-phrasing`: `"easily"` missed (`vague.json` matches `"easy"`), `"before exams start next month"` caused `"next month"` to count as a firm timeframe, and spelled-out currency (`"twenty thousand rupees"`) / idiomatic phrases (`"put our tuition center online"`) are not parsed by numeric/noun patterns.
  - `eval-11-long-ngo`: `"multi-language support"` falsely matched the post-launch `"support"` keyword check in `missing.ts`.
  - `eval-13-photography-portfolio`: mentioning both `"portfolio"` and `"contact"` inside compound phrases triggered the `>= 2` page-name heuristic and suppressed the missing `pages` gap.
- **External Human User Testing (`docs/USER-TESTING.md`):** Five external human responses have **not yet been collected** and remain cleanly marked `Not yet collected` rather than filled with simulated feedback.
- **Mobile Throttled Lighthouse Performance (`83` vs `90` target):** Desktop Lighthouse achieved **100** Performance / **100** Accessibility / **100** Best Practices (`0.3 s` LCP, `20 ms` TBT). Mobile Lighthouse (simulated 4x CPU throttle) achieved **100** Accessibility / **100** Best Practices / **83** Performance (`1.4 s` FCP/LCP, `0.021` CLS, `620 ms` TBT from initial font/style layout + React mount).
- **Deferred Stretch Items:** Local session snapshots, multi-step edit undo/redo stack, and guided onboarding tour were omitted for Round 2.

---

## 5. Round 3 Improvements (Designed For, Not Built in Round 2)

1. **Contradiction and Conflict Detection:** Compare extracted findings within the same pasted client request to flag direct conflicts—such as `"around 15k"` versus `"strictly under 10k"`, competing page counts, or conflicting delivery dates (`"by Friday"` vs `"end of next month"`). Conflicting pairs will surface as an `Unclear` finding citing both exact verbatim quotes and generating a single merged clarifying question so estimators spot scope contradictions before quoting.
2. **Client Reply Loop (Human-Approved Promotion):** Allow users to paste client answers to the generated open questions directly into a companion panel, match answers to open `Missing` and `Unclear` items, and preview proposed `Brief` updates annotated with exact reply quotes (`source: 'client-reply'`). Nothing will automatically overwrite agreed scope: items transition to `Confirmed` only when explicitly accepted by the user, keeping every brief line traceable.
3. **Quote-Verified Opt-In AI Extraction:** Provide an optional, bring-your-own-key extraction pass (API key held strictly in browser memory behind an explicit privacy consent toggle warning that message text leaves the browser) to catch idiomatic phrasing, spelled-out currencies (`"twenty thousand"`), and unusual industry requests missed by regex/lexicons. Every candidate finding (`source: 'ai'`) must pass the same `input.slice(start, end) === quote` runtime check or be discarded, leaving the offline deterministic engine as the default zero-hallucination core.

---

## 6. Verification Evidence Log

### Automated Test & Build Suite (`npm run typecheck && npm run lint && npm test && npm run build`)
- **`tsc -b` (`typecheck`):** Passed (0 errors).
- **`eslint .` (`lint`):** Passed (0 errors, 0 warnings).
- **`vitest run` (`npm test`):** **11 test files passed (11), 33 tests passed (33)** in `33.45 s`:
  - `src/tests/smoke.test.tsx` (1)
  - `src/tests/engine/detectors.test.ts` (9)
  - `src/tests/engine/invariants.test.ts` (4)
  - `src/tests/engine/golden-bakery.test.ts` (2)
  - `src/tests/engine/differentiators.test.ts` (4)
  - `src/tests/engine/evaluation.test.ts` (1 — 15 hand-labeled requests)
  - `src/tests/engine/export.test.ts` (1)
  - `src/tests/engine/robustness.test.ts` (5 — 5,000-char cap < 100 ms, XSS strings, surrogate emoji, CRLF/zero-width, empty/whitespace)
  - `src/tests/ui/app-core.test.tsx` (3 — including `axe-core` check & XSS plain-text assertion)
  - `src/tests/ui/app-workflow.test.tsx` (2 — validation state, multi-tab edit preservation, copy, discard confirm modal)
  - `src/tests/ui/differentiators.test.tsx` (1 — Readiness radar, Requirement DNA one-click question add, Tone switcher, Confirmation Sheet)
- **`vite build`:** Succeeded (`dist/assets/index-B2_51nx1.js 220.30 kB / 68.51 kB gzip`, plus lazy chunks `WorkspaceView-nqj7QC2U.js`, `CommandPalette-C15pu9Lp.js`, `analyze-B2Qdkubl.js`, `ExplainerModal-BvmL8frV.js`, `ShortcutsDialog-DpuuvB-j.js`).

### Live Deployment Audits (`https://immortal-codeastra-hackathon.vercel.app`)
- **Playwright Functional & Keyboard Walkthrough:** Typed `"Build a modern website quickly"` -> `Ctrl+Enter` -> Review desk -> `?` shortcuts modal open/Escape -> `Ctrl+K` Command Palette -> Brief shows `"To be confirmed"` -> Clear -> Bakery sample (`"Build a modern website"`, `"online ordering option"`, `"I will send the photos"`, `"around 15k"`, `"text owner"` missing) -> **0 console errors, 0 page errors**.
- **Playwright Real Chromium `axe-core` Audit:** **0 violations** across all 8 views (`1440` light & dark input/review + `Brief`, `Questions`, `Requirements`, `Confirmation` tabs).
- **Playwright Responsive Overflow Audit:** `overflow: false` (`scrollWidth <= clientWidth + 1`) across `1440x900`, `768x1024` (light & dark), and `360x780` (light & dark).
- **Lighthouse (`--quiet` on live URL):**
  - **Desktop:** Performance **100**, Accessibility **100**, Best Practices **100**, CLS `0.001`, TBT `20 ms`, LCP `0.3 s`, FCP `0.3 s`.
  - **Mobile:** Performance **83**, Accessibility **100**, Best Practices **100**, CLS `0.021`, TBT `620 ms`, LCP `1.4 s`, FCP `1.4 s`.

---

## 7. Disclosures

- **Template Disclosure:** Initial scaffolded using Vite `react-ts` (`create-vite`), then configured for React 18 strict TypeScript and Tailwind CSS.
- **AI Assistance Disclosure:** Built with **Antigravity** (Google DeepMind agentic coding assistant), which generated deterministic engine detectors, UI components, automated Vitest/Playwright tests, and documentation drafts. Team leader **Nithish Ravi** reviewed, steered, verified invariants, resolved deployment constraints, and validated every build and live audit.
