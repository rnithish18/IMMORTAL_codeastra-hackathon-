# BriefReady Architecture

BriefReady ("The Evidence Desk") is a 100% browser-side, deterministic, rule-based project scoping workbench built with Vite, React 18, strict TypeScript, and Tailwind CSS.

---

## 1. End-to-End Engine Pipeline

The core engine resides in [`src/engine/`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/analyze.ts) with zero React or DOM imports:

```text
raw input (string)
  └─> normalizeInput()         [normalize.ts]  5,000-char cap, surrogate guard, UTF-16 indexMap
        └─> splitSegments()    [sentences.ts]  bullets, numbered lists, emoji, ellipsis, chat lines
              ├─> detectDeliverables()         [detectors/deliverables.ts]
              ├─> detectApproximations()       [detectors/approximations.ts]
              ├─> detectFeatures()             [detectors/features.ts]
              ├─> detectConstraints()          [detectors/constraints.ts]
              ├─> detectDates()                [detectors/dates.ts]
              ├─> detectResponsibilities()     [detectors/responsibilities.ts]
              └─> detectVagueTerms()           [detectors/vague.ts]
                    └─> dedupeFindings()       [analyze.ts] Enforces input.slice(start, end) === quote
                          └─> detectMissingDecisions() [missing.ts] 14 topics + photos/text sub-aspects
                                └─> Outputs:
                                      ├─ buildBrief()             [brief.ts]        Confirmed-only Brief + To be confirmed
                                      ├─ buildChecklist()         [brief.ts]        Deliverables/Features + Needs client answer
                                      ├─ buildQuestions()         [questions.ts]    Merged, quote-citing P1->P2->P3 list
                                      ├─ buildRequirementCards()  [requirements.ts] REQ/UNC/GAP cards + separate suggestions
                                      ├─ buildReadinessReport()   [readiness.ts]    6-area count-based readiness
                                      └─ buildConfirmationSheet() [confirmation.ts] Printable client sign-off sheet
```

---

## 2. Exact Offset Preservation (`normalizeInput` & `mapSpanToRaw`)

To support messy real-world pastes (Windows `\r\n`, curly quotes `‘’“”`, en/em dashes `–—`, NBSP `\u00A0`, zero-width chars `\u200B`/`\uFEFF`, emoji surrogate pairs) without ever breaking verbatim quoting:

1. `normalizeInput` caps analysis at `MAX_INPUT_CHARS = 5000`. If index `5000` splits a UTF-16 surrogate pair (`isHighSurrogate`), the slice stops at `4999` so characters remain valid Unicode.
2. As characters are normalized into `clean`, `indexMap` stores for every character index in `clean` the exact starting UTF-16 code-unit index in `raw`, plus a sentinel entry at `clean.length -> raw.length`.
3. `mapSpanToRaw(norm, cleanStart, cleanEnd)` converts regex match coordinates back into `raw` coordinates and slices directly from `norm.raw`, trimming outer whitespace on `raw`.
4. `dedupeFindings` verifies `rawInput.slice(f.start, f.end) === f.quote` on every non-`missing` finding before returning anything to the UI.

---

## 3. Nested Spans & Overlap Resolution

Client sentences frequently combine explicit deliverables with vague modifiers (for example `"modern"` inside `"Build a modern website"`):

- `dedupeFindings` sorts spanned findings deterministically (`start` ascending, longer span first, `confirmed` before `unclear`).
- Overlaps between findings sharing both **label** and (**exact span** or **category**) are collapsed to keep the broader/earlier match.
- Cross-label overlaps (`confirmed` deliverable spanning over an `unclear` modifier inside it) are deliberately **preserved**.
- On the UI side, [`OriginalPane.tsx`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/ui/components/OriginalPane.tsx) runs `buildSegmentedSlices`, collecting every finding's `start` and `end` offsets into sorted boundaries and rendering non-overlapping React text slices (`<mark>` elements or plain text nodes). Nothing uses `dangerouslySetInnerHTML`.

---

## 4. Confirmed-Only Outputs & Missing-Decision Tracking

- **Brief (`buildBrief`):** Inspects strictly `findings.filter((f) => f.label === 'confirmed')`. Unconfirmed categories default strictly to `TO_BE_CONFIRMED` (`"To be confirmed"`).
- **Client Confirmation Sheet (`buildConfirmationSheet`):** Lists verbatim confirmed quotes (`"What we understood (in your words)"`) alongside prioritized questions (`"Decisions we need from you"`) and a clear non-binding draft disclaimer.
- **Granular Missing Decisions (`detectMissingDecisions`):** Evaluates 14 core scoping topics against `confirmed` findings and targeted text cues. For content ownership (`decision:content-owner`), mentioning `photos` without `text` still raises `decision:text-owner` (and vice versa), ensuring half-answered ownership isn't silently marked complete.
- **Requirement DNA (`buildRequirementCards`):** Assigns sequential codes (`REQ-XX`, `UNC-XX`, `GAP-XX`). For `feature` and `deliverable` findings, [`feature-decisions.json`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/lexicons/feature-decisions.json) attaches opt-in prompt suggestions labeled explicitly as *"Common decisions for this kind of feature. Not stated by the client."* Users can add them as client questions without ever mutating Confirmed brief facts.

---

## 5. Readiness Calculation (Zero Fabricated Scores)

[`readiness.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/readiness.ts) evaluates 6 scoping areas (`Scope`, `Timeline`, `Budget`, `Content & ownership`, `Approval & done`, `Technical & hosting`) across 15 underlying topics:

- **Settled (`1.0`):** At least one `confirmed` finding (or explicit suppression on non-quoted checks such as pages/references/approval/done/revisions/hosting).
- **Partly (`0.5`):** Mentioned via `unclear` findings only (for example `"15k"` or `"quickly"`).
- **Open (`0`):** Unsettled / Missing.
- Each area reports `settledCount`, `partlyCount`, `totalTopics`, and `scoreRatio = (settledCount + 0.5 * partlyCount) / totalTopics`. No probability, cost estimate, or "risk" rating is ever shown.

---

## 6. UI Split, Accessibility & Performance Architecture

- **Route & Chunk Splitting:** [`App.tsx`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/ui/App.tsx) keeps the initial landing desk lightweight (`205.63 kB` raw / `63.44 kB` gzip on initial bundle) and lazy-loads `WorkspaceView`, `CommandPalette`, `ExplainerModal`, `ShortcutsDialog`, `MyWordsModal`, `SampleGallery`, `HeroDemo`, `RequestMinimap`, plus dynamic `import('../engine/workspaceBundle')` when analysis starts.
- **Human-in-the-Loop Explainability & Overrides:** [`explain.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/explain.ts) exposes rule metadata (`detectorId`, `ruleId`, `matchedBy`, `searchedCues`), while [`overrides.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/overrides.ts) applies user selections (`source: 'user'`), demotions, and dismissals deterministically while preserving `input.slice(start, end) === quote`.
- **Evidence Threads:** [`EvidenceThreads.tsx`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/ui/components/EvidenceThreads.tsx) overlays an `aria-hidden` SVG layer on `lg` viewports, connecting the active `ReviewTable` row anchor to its exact `<mark>` in `OriginalPane` (or the paper-margin Gap anchor for `missing` items) using `ResizeObserver` and `requestAnimationFrame` throttling.
- **Zero-Network Privacy:** Typography (`@fontsource/fraunces` `700`, `@fontsource/inter` `400`, `@fontsource/jetbrains-mono` `400` latin subsets, 3 `.woff2` files) bundles locally with no CDN or Google Fonts requests, and no analytics scripts are present.

---

## 7. Round 3 Extension Hooks (Designed In, Inactive in Round 2)

[`FindingSource`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/types.ts#L18) defines `'rule' | 'user' | 'ai' | 'client-reply'`, and [`analyze()`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/analyze.ts#L76) separates rule extraction (`spanned`) from `missing` suppression and document generation (`buildBrief`, `buildChecklist`, `buildQuestions`). Round 3 features — intra-request contradiction detection, client reply matching/promotion, and opt-in BYOK quote-verified AI extraction — plug into this seam without altering any downstream UI contracts.
