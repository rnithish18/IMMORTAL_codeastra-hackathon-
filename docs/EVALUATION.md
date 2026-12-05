# BriefReady Engine Evaluation (15 Hand-Labeled Requests)

Evaluated deterministically using [evaluation.test.ts](file:///c:/Users/rdars/Downloads/AI/immortal_codeastra(hackathon)/src/tests/engine/evaluation.test.ts) on commit `fb4ba02` (`15` diverse hand-labeled realistic client requests across WhatsApp fragments, formal emails, Hinglish phrasing, bullet lists, and long multi-paragraph briefs).

All numbers below are exact measured counts with zero rounding up and zero cherry-picking.

---

## Summary Metrics

| Category | Caught / Expected | Exact Rate |
|---|---|---|
| **Confirmed** (deliverables, features, dates, budgets, platforms, quantities, exclusions, responsibilities) | **76 / 78** | **97.4%** |
| **Unclear** (vague terms, approximations, urgency words, uncurrencied budgets, tentative questions) | **36 / 37** | **97.3%** |
| **Missing** (expected unsettled decision gaps) | **59 / 62** | **95.2%** |
| **Offset Invariant (`input.slice(start, end) === quote`)** | **100%** (all findings across 15 cases) | **100.0%** |

---

## Per-Case Results

| Case ID | Style | Confirmed | Unclear | Missing | Missed Items |
|---|---|---|---|---|---|
| `eval-01-golden` | Very short chat | 1/1 | 2/2 | 6/6 | — |
| `eval-02-bakery` | WhatsApp business request | 3/3 | 3/3 | 5/5 | — |
| `eval-03-hinglish` | Hinglish WhatsApp chat | 2/2 | 5/5 | 4/4 | — |
| `eval-04-clinic-email` | Detailed formal email | 9/10 | 0/0 | 2/2 | `Confirmed: 2 rounds of revisions` |
| `eval-05-coaching-app` | Bullet-list WhatsApp | 5/5 | 3/3 | 5/5 | — |
| `eval-06-boutique` | WhatsApp retail brief | 8/8 | 4/4 | 4/4 | — |
| `eval-07-saas-landing` | Startup email | 7/8 | 0/0 | 3/3 | `Confirmed: before 15 Dec` (matched `15 Dec` only) |
| `eval-08-unusual-phrasing` | Colloquial indirect phrasing | 1/1 | 0/1 | 4/5 | `Unclear: easily`, `Missing: deadline` |
| `eval-09-restaurant-bullets` | Bullet list with emojis | 6/6 | 0/0 | 4/4 | — |
| `eval-10-minimal-poster` | Short design request | 3/3 | 3/3 | 4/4 | — |
| `eval-11-long-ngo` | Long multi-paragraph email | 12/12 | 0/0 | 1/2 | `Missing: support` |
| `eval-12-tentative-agency` | Vague agency inquiry | 4/4 | 9/9 | 5/5 | — |
| `eval-13-photography-portfolio` | Freelancer DM | 4/4 | 3/3 | 4/5 | `Missing: pages` |
| `eval-14-indian-english-corporate` | Indian-English corporate mail | 3/3 | 4/4 | 3/3 | — |
| `eval-15-chatbot-api` | Technical API + bot request | 8/8 | 0/0 | 5/5 | — |

---

## Honest Failure Analysis (Every Miss Explained)

1. **`Confirmed: 2 rounds of revisions` (`eval-04-clinic-email`)**: `constraints.ts` matches `revisions` and `rounds of changes`, so `"2 rounds of revisions"` was not captured as a Confirmed constraint quote (though `missing.ts` suppressed the missing-revisions gap).
2. **`Confirmed: before 15 Dec` (`eval-07-saas-landing`)**: `dates.ts` matched `"15 Dec"` rather than including the preceding `"before"` bound preposition.
3. **`Unclear: easily` (`eval-08-unusual-phrasing`)**: `vague.json` currently lists `"easy"` without its adverb `"easily"`. In addition, spelled-out currency amounts (`"twenty thousand rupees"`) and implicit deliverables (`"put our tuition center online"`) are missed by numeric/noun rules.
4. **`Missing: deadline` (`eval-08-unusual-phrasing`)**: `"before exams start next month"` caused `"next month"` to match as a Confirmed relative timeframe even though it describes an external event rather than a firm delivery promise.
5. **`Missing: support` (`eval-11-long-ngo`)**: `"multi-language support"` contains the token `"support"`, which falsely suppressed the missing post-launch support/maintenance decision.
6. **`Missing: pages` (`eval-13-photography-portfolio`)**: Having `"portfolio"` (part of `"portfolio website"`) plus `"contact"` (part of `"contact form"`) triggered the >=2 page-names heuristic in `missing.ts`, suppressing the missing page-count gap.

