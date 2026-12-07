# BriefReady — Round 2 Submission Report (CodeAstra India 2026)

- **Live Deployed App:** https://immortal-codeastra-hackathon.vercel.app
- **Public GitHub Repository:** https://github.com/rnithish18/IMMORTAL_codeastra-hackathon-
- **Team:** IMMORTAL — Nithish Ravi (Team Leader)
- **Window:** CodeAstra India 2026 Round 2 (Sat 5 Dec 2026 – Tue 8 Dec 2026)

---

## 1. Completed Features (Verified Working End-to-End)

- **Browser-Only Deterministic Analysis Engine (`src/engine/`):**
  - Offset-preserving input normalizer (`MAX_INPUT_CHARS = 5000`, surrogate-pair boundary guard, UTF-16 `indexMap`) guaranteeing `input.slice(start, end) === quote` verbatim on every quoted finding.
  - Chat, bullet, numbered-list, ellipsis, emoji, and unpunctuated fragment splitter (`sentences.ts`).
  - Seven rule-based detectors (`deliverables`, `features`, `approximations`, `constraints`, `dates`, `responsibilities`, `vague`) with nested cross-label preservation, plus **Hinglish & Tanglish mixed-language support** (`jaldi`, `turant`, `thoda`, `kuch`, `simple sa`, `basic sa`, `mast`, `ekdum`, `jaise <ref>`, `waisa hi`, `kaafi`, `cheap and best`, `as soon as possible bro`, `seekiram`, `konjam`, `romba simple`, `nalla`, `vera level`, `athu mathiri`).
  - 14-point unsettled decision detector (`missing.ts`) with granular `photos` vs `text` ownership tracking and context-aware `support` & `pages` checks.
  - `Confirmed`-only Brief, Checklist, `P1 -> P2 -> P3` Questions (with `WhatsApp`/`Email`/`Formal` tones), Requirement DNA (`REQ`/`UNC`/`GAP` + separated suggestions), Readiness Radar (topic counts only, zero risk labels), and **Branded Client Confirmation Sheet** (6 accessible accent presets + self-contained offline HTML download).
- **The Evidence Desk Signature UI & Stretch Polish (`src/ui/`):**
  - **Fog / Fact View Toggle (`What they wrote` | `What's settled`, shortcut `F`):** Smoothly dims unconfirmed text (`opacity-25`, blur-free) while keeping Confirmed quotes sharp, displaying `"N words settled of M"` with an accessible span-calculation tooltip.
  - **Marginalia for Missing Decisions:** Tilted (`<= 1 deg`) dashed paper margin slips (`No deadline stated`, `Text owner unclear`, etc.) linked via `aria-describedby` with `"Ask"` buttons scrolling directly to the corresponding Question card (collapsing to a `"N gaps"` drawer on mobile/tablet).
  - **Request Evidence Minimap:** Slim vertical desktop/tablet rail beside the request text with clickable solid/striped/dashed ticks jumping straight to evidence spans.
  - **Verifiable Trust Meter:** Header badge (`"0 requests sent with your text"`) backed by `PerformanceObserver('resource')` + `fetch`/`XMLHttpRequest` wrappers active after paste/analysis, with a `"How is this measured?"` explanation popover.
  - **Animated Skippable Hero Demo & 8-Card Sample Gallery:** Fixed-height looping workflow preview (`Skip` + `"Try it yourself"`) above an 8-card real-style Sample Gallery with `"Notice:"` hints.
  - **Before / After Split Slider, Per-Section Undo/Redo & `"Ready to send"` Stamp:** Interactive raw-vs-brief split slider (`Compare Raw vs Brief`), per-field Undo/Redo/Reset in `BriefEditor`, user-triggered `"Ready to send"` stamp when all P1 questions are marked asked, and stacked Toast notifications.
  - **Human-in-the-Loop Transparency & Accessibility Controls (Final Polish):**
    - **"Why this?" Explainer (`explain.ts`, `WhyThisPopover.tsx`):** Info icon on every review row, requirement card, and selected phrase showing detector name, `ruleId`, `matchedBy`, exact quote + offsets, reason, *"What would make this Confirmed"* (Unclear), and searched cues not found (Missing).
    - **"Teach the desk" Overrides (`overrides.ts`):** Select text in `OriginalPane` to mark Confirmed/Unclear/Ignore with Category & Topic, or `Demote`/`Dismiss`/`Undo correction` in `ReviewTable`; preserves `input.slice(start, end) === quote`, tags `"Added by you"` / `"Confirmed by you"`, rebuilds Brief/Checklist/Questions live, and preserves matching overrides across re-runs.
    - **"My words" Personal Dictionary (`customDictionary.ts`, `MyWordsModal.tsx`):** Browser-only `localStorage` phrase watchlist with Export JSON, strictly validated Import JSON (no HTML), Delete all, and `matchedBy: 'your dictionary'`.
    - **Comfort Controls & Judge Fast Path:** 3-step text size (`Default` / `Comfort` / `Large`), High Contrast mode, Reduce Motion toggle (persisted in `localStorage`), and one-click `"Try the golden example"` opening Fog/Fact `"What's settled"` view.
  - **Installable Offline PWA:** `vite-plugin-pwa` manifest, generated icons, and idle-registered prompt-update Service Worker (`registerType: 'prompt'`, `NetworkFirst` HTML, `"Reload for the latest version"` banner). Still 100% static client-side with zero backend or persistence.

---

## 2. Technology and Implementation Details

- **Frontend Stack:** Vite `^6.3.5`, React `^18.3.1`, TypeScript `^5.8.3` (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, `noUncheckedIndexedAccess: true`, `@typescript-eslint/no-explicit-any: error`), Tailwind CSS `^3.4.17`, `lucide-react`, `cmdk`, `vite-plugin-pwa`, and 3 self-hosted `.woff2` `@fontsource` weights (`Fraunces 700`, `Inter 400`, `JetBrains Mono 400`, `font-display: swap`) with zero external network requests.
- **Verification Stack:** Vitest `^3.1.2`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `axe-core` (unit + Chromium), Playwright, and Google Lighthouse.
- **Hardest Technical Problems Solved:**
  1. **Exact UTF-16 Offset Invariant (`indexMap`):** Normalizing CRLF, smart quotes, zero-width characters, and capped inputs while guaranteeing `input.slice(start, end) === quote`.
  2. **XSS-Safe Nested Evidence Highlights (`buildSegmentedSlices`):** Splitting text strictly at sorted finding boundaries into plain React nodes with zero `dangerouslySetInnerHTML`.
  3. **Bundle & Lazy Architecture:** Splitting `WorkspaceView`, `workspaceBundle`, `CommandPalette`, `SampleGallery`, `HeroDemo`, `RequestMinimap`, and modals keeps initial landing JS at `205.63 kB` raw (`63.44 kB` gzip) and CSS at `31.09 kB` (`6.65 kB` gzip). Top 5 bundle contributors (rendered bytes before Priority B UI): `app:src/ui` (`249.39 KB`), `react-dom` (`131.60 KB`), `app:src/engine` (`106.09 KB`), `lucide-react` (`26.08 KB`), `react-remove-scroll` (`14.76 KB`).

---

## 3. Changes from Round 1 Plan & Why

1. **Vercel Hosting with GitHub Actions CI:** GitHub Pages repository enablement remained unenabled (`has_pages: False`); deployed publicly on Vercel (`https://immortal-codeastra-hackathon.vercel.app`) with `.github/workflows/ci.yml` enforcing `typecheck` + `lint` + `test` + `build`.
2. **Tier 1–3 Innovations & Usability Additions:** Added Fog/Fact lens, Marginalia, Minimap, Trust Meter, Requirement DNA, Readiness Radar, Branded HTML Confirmation Sheet, Hinglish/Tanglish support, PWA offline support, 8-card Sample Gallery, Before/After slider, and per-section Undo/Redo to make the brief directly usable with clients while keeping every metric count-derived and honest.

---

## 4. Honest Gaps & What Does Not Work Yet

- **Blind Held-Out Engine Misses (`docs/EVALUATION.md`):** On the 15-request tuning set, all 6 earlier misses are closed (**`77/77` Confirmed, `37/37` Unclear, `62/62` Missing**). On the untuned 10-request blind held-out set, scores are **`34/41` (`82.9%`) Confirmed, `9/11` (`81.8%`) Unclear, `41/42` (`97.6%`) Missing** (`100%` offset invariant), because rule patterns miss unseen verbs (`"Require a corporate website"`), uncurated adjectives (`"classy"`, `"seamless"`), inserted qualifiers (`"doctor photos"`), and stative possession (`"i have logo"`). Hinglish/Tanglish coverage is partial and rule-based.
- **External Human User Testing (`docs/USER-TESTING.md`):** Status remains **Not yet collected** until genuine tester responses are gathered.
- **Mobile Throttled Lighthouse Performance:** Achieved **100** Accessibility, **100** Best Practices, and **100** SEO across 6 Lighthouse runs (3 Desktop + 3 Mobile against `vite preview`), with **79–85** Desktop Performance (`0.2–0.3 s` FCP/LCP, `330–470 ms` TBT) and **69–74** Mobile Performance (`0.8–0.9 s` FCP/LCP, `0.013` CLS, `1,470–6,300 ms` 4x-throttled synthetic TBT).

---

## 5. Round 3 Improvements (Designed For, Not Built in Round 2)

1. **Contradiction and Conflict Detection:** Compare extracted findings within one request to surface conflicting statements (e.g., `"around 15k"` vs `"under 10k"`, competing page counts, or conflicting deadlines) as `Unclear` items citing both verbatim quotes and generating a merged clarifying question.
2. **Client Reply Loop (Human-Approved Promotion):** Paste client answers to open questions, match proposed brief updates with exact reply citations (`source: 'client-reply'`), and promote items to `Confirmed` only upon explicit user acceptance.
3. **Quote-Verified Opt-In AI Extraction:** Optional bring-your-own-key extraction pass (API key kept strictly in browser memory behind an explicit consent toggle) to handle unseen idioms and spelled-out amounts while discarding any candidate failing `input.slice(start, end) === quote`.

---

## 6. Verification Evidence Log

- **`npm run typecheck` (`tsc -b`), `npm run lint` (`eslint .`), `npm run build`:** Passed (`0` errors, `0` warnings).
- **`npm test` (`vitest run`):** **18 test files passed (18), 50 tests passed (50)** — covering invariants, 15-case tuning eval, 10-case blind held-out eval, Tier 2 Hinglish/Tanglish & branded HTML export, Tier 1 Trust Meter (`0` network calls), Fog/Fact, Marginalia, Minimap, Tier 3 Compare/Undo/Redo/Stamp, Priority B ("Why this?", "Teach the desk" overrides, "My words" dictionary, Comfort controls), Priority C Golden fast path, and `axe-core`.
- **Chromium Playwright Audits (`vite preview` + Live Vercel `https://immortal-codeastra-hackathon.vercel.app`):**
  - Functional & keyboard flows across Tiers 1–3 and Priority B/C passed with **0 console errors** and **0 page errors**.
  - Chromium `axe-core`: **0 violations** across Desktop (`1440` Light, Dark, High-Contrast, Why-This) and Mobile (`360px` `Large` text + High-Contrast).
  - Responsive overflow (`360px` at `Large` text size, `768px`, `1440px` light & dark): `overflow: false` on all checks (`landing=false`, `workspace=false`).
  - PWA assets (`/manifest.webmanifest`, `/sw.js`, `/pwa-192x192.png`): `HTTP 200` and live Service Worker registration verified.

---

## 7. Disclosures

- **Template Disclosure:** Scaffolded with Vite `react-ts` (`create-vite`), adapted to React 18 strict TypeScript and Tailwind CSS.
- **AI Assistance Disclosure:** Built with **Antigravity** (Google DeepMind agentic coding assistant), which generated deterministic engine modules, UI components, automated Vitest/Playwright suites, and documentation under Nithish Ravi's specification. Team leader **Nithish Ravi** reviewed, steered, tested, and verified all code, invariants, and live deployments.
