# BriefReady — Round 2 Submission Notes (CodeAstra India 2026)

- **Live Deployed URL:** https://immortal-codeastra-hackathon.vercel.app
- **Public GitHub Repo:** https://github.com/rnithish18/IMMORTAL_codeastra-hackathon-
- **Team:** IMMORTAL — Nithish Ravi

> _Note: Milestone 4 core workflow is deployed and verified live on Vercel; Milestone 5, 5B, and 6 items are actively being completed and will update this document before final submission._

## Completed Features (Verified So Far)
- Offset-preserving input normalizer (`5,000`-character cap, CRLF/smart-quote/zero-width mapping, exact raw UTF-16 indices)
- Deterministic chat/bullet/emoji segment splitter and seven rule-based detectors (deliverables, features, approximations, constraints, dates, responsibilities, vague terms)
- 14-point missing-decision detector with granular content-ownership tracking (`photos` vs `text`)
- Pure `analyze(input)` pipeline enforcing `input.slice(start, end) === quote` and `Confirmed`-only brief generation
- React `ErrorBoundary`, light/dark theme toggle, landing hero with live trace preview, 6 sample requests, plain-text nested highlighter, filterable Review table, Trust Guarantees explainer modal, and preview Brief/Checklist/Questions tabs

## Technology and Implementation Details
- **Stack:** Vite + React 18 + TypeScript (strict mode, `noImplicitAny`, `no-explicit-any` via ESLint) + Tailwind CSS + Vitest + React Testing Library + `axe-core` + Playwright + self-hosted `@fontsource` fonts (`Fraunces`, `Inter`, `JetBrains Mono`).
- **Hardest technical problems:** Guaranteeing `input.slice(start, end) === quote` across CRLF/zero-width/smart-quote normalization via an exact `indexMap`, and rendering overlapping/nested findings (such as `"modern"` inside `"Build a modern website"`) via interval-boundary segmentation without `dangerouslySetInnerHTML`.

## Verification Snapshot (Vercel Production)
- **URL checked:** https://immortal-codeastra-hackathon.vercel.app (`HTTP 200`, 9/9 local assets loaded, 0 failed requests, 0 console/page errors).
- **Flows checked live in headless Chromium:** Golden sample (`"Build a modern website quickly"`) and Bakery sample (`"Build a modern website quickly for my bakery..."`).
- **Automated suite (`npm test`):** 7 test files, 25/25 tests passed.

## Round 3 Improvements (Planned, Not Built in Round 2)
1. **Contradiction and conflict detection:** Compare extracted findings within one request to surface conflicting statements such as competing budgets, conflicting page counts, or mismatched deadlines. Each detected conflict will become an `Unclear` item citing both verbatim quotes and generating one targeted clarifying question so disputes are caught before quoting.
2. **Client reply loop:** Allow users to paste client replies after sending open questions, match answers to open `Missing` and `Unclear` items, and preview proposed brief updates with exact reply citations. Items only transition to `Confirmed` after explicit user acceptance, recalculating open counts and keeping the brief an evidence-backed living document.
3. **Quote-verified optional AI extraction:** Provide an opt-in, bring-your-own-key extraction pass (key kept strictly in browser memory behind an explicit consent toggle warning that text leaves the browser) to catch unusual phrasing missed by rules. Every candidate finding must still pass `input.slice(start, end) === quote` or it is discarded, keeping the offline rule engine as the zero-hallucination default.
