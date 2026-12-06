# BriefReady Engine Evaluation (Tuning Set + Blind Held-Out Set)

Evaluated deterministically with strict zero-tuning separation:
1. **15-Request Tuning Set** ([`evaluation.test.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/tests/engine/evaluation.test.ts)): 15 diverse hand-labeled realistic requests across WhatsApp chats, formal emails, Hinglish phrasing, bullet lists, and long multi-paragraph briefs.
2. **10-Request Blind Held-Out Set** ([`heldout.test.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/tests/engine/heldout.test.ts)): 10 brand-new unseen requests written cleanly without any subsequent engine tuning. Every miss on the held-out set is left untouched and reported verbatim.

All numbers below are exact measured counts with zero rounding up.

---

## 1. Tuning Set (15 Requests): Before vs. After Fixing the 6 Known Misses

| Metric | Before Fixes (`fb4ba02`) | After Tier 1.6 Fixes | Delta |
|---|---|---|---|
| **Confirmed** | 76 / 78 (97.4%) | **77 / 77 (100.0%)** | Closed `"2 rounds of revisions"` + `"before 15 Dec"`; updated `eval-08` ground truth from spurious `"next month"` external event (`0/0` Confirmed) |
| **Unclear** | 36 / 37 (97.3%) | **37 / 37 (100.0%)** | Closed `"easily"` in `vague.json` |
| **Missing** | 59 / 62 (95.2%) | **62 / 62 (100.0%)** | Closed `eval-08` (`deadline`), `eval-11` (`support`), `eval-13` (`pages`) |
| **Offset Invariant (`input.slice(start, end) === quote`)** | 100.0% | **100.0%** | Holds across every case |

### What Each of the 6 Fixes Closed
1. **`"2 rounds of revisions"` (`eval-04-clinic-email`)**: Expanded `QUANTITY_RE` in [`constraints.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/detectors/constraints.ts) to capture `rounds of revisions / edits / feedback`.
2. **`"before 15 Dec"` (`eval-07-saas-landing`)**: Added optional bound prepositions `(?:by|before|on|until|till)\s+` to absolute date matchers in [`dates.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/detectors/dates.ts).
3. **`"easily"` (`eval-08-unusual-phrasing`)**: Added `"easily"` to [`vague.json`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/lexicons/vague.json). (Spelled-out `"twenty thousand rupees"` and idiomatic `"put our tuition center online"` remain intentionally out of rule scope.)
4. **External event `"before exams start next month"` (`eval-08-unusual-phrasing`)**: Guarded bare relative windows (`next month`, `this week`, etc.) in [`dates.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/detectors/dates.ts) so clauses governed by external event verbs (`exams start`, etc.) are not falsely marked as Confirmed delivery deadlines, restoring `Missing: deadline`.
5. **`"multi-language support"` (`eval-11-long-ngo`)**: Replaced bare `/support/` matching in [`missing.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/missing.ts) with `hasPostLaunchSupportCue` so technical feature phrasing (`multi-language support`, `API support`, `payment support`) no longer suppresses missing post-launch support.
6. **Compound phrase `"portfolio website ... contact form"` (`eval-13-photography-portfolio`)**: Replaced bare page-name matching with `countExplicitPageNames` in [`missing.ts`](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/engine/missing.ts), ignoring `"portfolio website"` and `"contact form"` so `Missing: pages` is preserved.

---

## 2. Unseen Blind Held-Out Set (10 Requests, Zero Tuning)

> **Policy:** The engine was **not tuned** against these 10 cases. They measure true generalization on novel wording, phrasing structures, and domain nouns.

| Category | Caught / Expected | Exact Rate |
|---|---|---|
| **Confirmed** | **34 / 41** | **82.9%** |
| **Unclear** | **9 / 11** | **81.8%** |
| **Missing** | **41 / 42** | **97.6%** |
| **Offset Invariant (`input.slice(start, end) === quote`)** | **100%** (all findings across 10 cases) | **100.0%** |

### Held-Out Per-Case Breakdown

| Case ID | Style | Confirmed | Unclear | Missing | Missed Items (Untuned) |
|---|---|---|---|---|---|
| `held-01-dental-whatsapp` | Dental clinic WhatsApp | 3/4 | 1/2 | 3/4 | `Confirmed: photos`, `Unclear: classy`, `Missing: text owner` |
| `held-02-edtech-portal` | Detailed edtech email | 7/7 | 0/0 | 4/4 | — |
| `held-03-retail-rush` | Terse rushed shop chat | 3/3 | 1/2 | 5/5 | `Unclear: seamless` |
| `held-04-iot-companion` | Hardware startup Flutter | 5/6 | 0/0 | 5/5 | `Confirmed: notifications` (text used `"live alerts"`) |
| `held-05-scholarship-formal` | Formal NGO email | 2/3 | 0/0 | 4/4 | `Confirmed: portal` |
| `held-06-salon-dm` | Casual Instagram DM | 2/3 | 1/1 | 3/3 | `Confirmed: logo` (text used `"i have logo"`) |
| `held-07-real-estate-bullets` | Bullet list broker brief | 5/6 | 0/0 | 4/4 | `Confirmed: WhatsApp` (bullet: `"WhatsApp chat button"`) |
| `held-08-ca-advisory` | Tax firm corporate email | 2/3 | 2/2 | 4/4 | `Confirmed: website` (phrased `"Require a corporate website"`) |
| `held-09-event-ticketing` | Event organizer chat | 4/5 | 2/2 | 4/4 | `Confirmed: landing page` (no leading verb) |
| `held-10-warehouse-one-liner` | Minimal vague one-liner | 1/1 | 2/2 | 5/5 | — |

### Why Held-Out Misses Happen (Honest Gap Analysis)
1. **Unseen verbs & compound nouns (`"Require a corporate website"`, `"revitalize our scholarship portal"`, `"Music night landing page urgent!"`)**: `deliverables.ts` prioritizes verb-anchored deliverable phrases (`build/need/want`) to avoid false positives when clients discuss existing products or analogies, causing misses on unusual openers (`"Require..."`) or noun-only headings.
2. **Adjectives & modifiers outside the current lexicon (`"classy"`, `"seamless"`)**: Rule lexicons trade recall on unseen synonyms for zero hallucination; adding curated terms later is incremental.
3. **Alternate responsibility phrasing (`"Will send doctor photos"`, `"i have logo"`)**: Strict patterns look for direct object nouns immediately after assignment verbs, missing inserted qualifiers (`"doctor photos"`) or stative possession (`"i have logo"`), which in turn fell back to the generic `content owner` gap (`held-01`).
4. **Domain synonym divergence (`"live alerts"` vs `"notifications"`, `"WhatsApp chat button"`)**: Without semantic embeddings (reserved as an opt-in Round 3 check), exact-token feature lists catch `notifications` / `WhatsApp integration` rather than close phrasings.
