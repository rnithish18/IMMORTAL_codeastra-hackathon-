# BriefReady Design System — "The Evidence Desk"

> **Core Visual Thesis:** *Nothing is invented, everything is traceable.*  
> The workspace feels like a crisp editorial desk: the client's original message sits on a warm paper note on the left, while the verified brief, checklist, and questions sit on clean document sheets on the right — physically linked by evidence threads and unmistakable gap slots.

---

## 1. Visual Identity & Aesthetic Principles

1. **Anti-Generic Craft:** Warm archival desk tones (`#F6F4EF`) and deep charcoal ink (`#171614`) instead of sterile `#FFFFFF` SaaS cards or purple-to-blue gradients. One confident deep forest-teal brand accent (`#14534A`) anchors primary actions.
2. **Evidence Over Guessing:** Every factual claim carries a verifiable quote badge or trace thread back to the client's exact phrase. Every missing decision wears a dashed amber/rose **Gap Marker** hatch so no reader can ever confuse a gap with an agreed fact.
3. **Color-Blind Safe & Multi-Cue Semantics:** Semantic label states NEVER rely on color alone. Every badge and inline highlight pairs color with a distinct icon and text label (`CheckCircle2` + `Confirmed`, wavy underline / `AlertTriangle` + `Unclear`, `CircleDashed` + `Missing`).
4. **High-Contrast Editorial Readability:** Minimum 4.5:1 WCAG AA text contrast across both light and dark modes, tabular numerals (`font-variant-numeric: tabular-nums`) on all counts and character meters, and generous line heights (`1.65` on pasted client notes).

---

## 2. Color Tokens (CSS Variables)

| Token | Light Theme | Dark Theme | Role & Contrast Notes |
|---|---|---|---|
| `--bg-desk` | `#F6F4EF` | `#111110` | Warm desk / obsidian canvas background |
| `--bg-surface` | `#FFFFFF` | `#1B1A18` | Elevated workspace panels & document cards |
| `--bg-paper` | `#FCFBF7` | `#171614` | Original client note sheet surface |
| `--bg-muted` | `#EEEBE2` | `#242320` | Secondary pills, subtle table headers |
| `--border-hairline` | `#DFD9CC` | `#312F2A` | 1px crisp structural dividers |
| `--text-ink` | `#171614` | `#F3F1EB` | Primary body copy (> 14:1 contrast) |
| `--text-secondary` | `#4E4A42` | `#BAB4A8` | Helper copy, metadata (> 7:1 contrast) |
| `--text-tertiary` | `#6B665C` | `#969084` | Subtle captions, line markers (>= 4.7:1 contrast) |
| `--brand-primary` | `#14534A` | `#4EB8A8` | Primary CTAs, active tabs, focus accents |
| `--on-brand` | `#FFFFFF` | `#06211C` | Text/icons on `--brand-primary` fills (>= 7:1 contrast) |
| `--brand-primary-hover` | `#0E3D36` | `#6AD0C1` | Hover state for primary buttons |
| `--brand-soft` | `#E4F0ED` | `#162E2A` | Subtle brand callout tint |
| `--confirmed-text` | `#0F5A43` | `#6DE2BB` | Confirmed label text & check icon (>= 6.5:1) |
| `--confirmed-bg` | `#E6F4EE` | `#102A22` | Confirmed highlight/chip fill |
| `--confirmed-border` | `#6DB89F` | `#2A785E` | Confirmed solid underline & thread stroke |
| `--unclear-text` | `#844702` | `#FBBF58` | Unclear label text & wave icon (>= 6.0:1) |
| `--unclear-bg` | `#FDF2DC` | `#2B200D` | Unclear highlight/chip fill |
| `--unclear-border` | `#DFAA4C` | `#916117` | Unclear wavy underline & thread stroke |
| `--missing-text` | `#7A2449` | `#F395BD` | Missing label text & dashed icon (>= 7.0:1) |
| `--missing-bg` | `#FAE9F0` | `#2C1420` | Missing chip fill & gap-slot hatch tint |
| `--missing-border` | `#D182A5` | `#8E3C62` | Dashed Gap Marker outline & margin anchor |

---

## 3. Typography & Scale (Self-Hosted via `@fontsource`)

Zero external Google Fonts requests — all font files ship locally via `@fontsource` to honor the strict zero-network privacy promise.

- **Display (`Fraunces`):** Editorial headings and empty-state hero (`600`, `700`).
- **UI Sans (`Inter`):** Navigation, tabs, labels, tables, buttons (`400`, `500`, `600`).
- **Evidence Mono (`JetBrains Mono`):** Quoted phrases, character offsets, raw client excerpts, shortcuts (`400`, `500`).

| Role | Size | Line Height | Weight |
|---|---|---|---|
| Hero Headline | `44px` (`2.75rem`, `2rem` on mobile) | `1.12` | `700` |
| Section Heading | `28px` (`1.75rem`) | `1.22` | `600` |
| Card Title | `20px` (`1.25rem`) | `1.35` | `600` |
| Body / Note Text | `16px` (`1rem`) | `1.65` | `400` |
| UI Control / Table | `14px` (`0.875rem`) | `1.5` | `500` |
| Caption / Chip / Offset | `12px` (`0.75rem`) | `1.4` | `500` |

---

## 4. Layout, Spacing & Elevation

- **Grid & Container:** 12-column responsive CSS Grid (`max-width: 1280px`, `24px` desktop gutter, `16px` mobile padding). Two-column split after analysis: 5 columns (`OriginalPane`) + 7 columns (6-tab workspace: `Review`, `Requirements`, `Brief`, `Checklist`, `Questions`, `Confirm Sheet`).
- **Header Chrome:** Crisp hairline border over solid translucent `bg-desk-bg/95` sticky bar (avoiding heavy full-width `backdrop-blur` filters that degrade mobile compositor scrolling and add visual haze).
- **Spacing Scale:** Strict 8px base (`4`, `8`, `12`, `16`, `24`, `32`, `48`, `64px`).
- **Radius & Borders:** `12px`–`16px` card radii, `8px` input/button radii, `1px solid var(--border-hairline)` everywhere.
- **Shadows:** Soft ambient paper shadows (`0 1px 2px rgba(23,22,20,0.04), 0 8px 24px -8px rgba(23,22,20,0.08)` in light mode).
- **Lazy Workspace Transitions:** `WorkspaceView`, modal dialogs, and the `analyze()` engine module load dynamically on demand behind an accessible `WorkspaceSkeleton` placeholder (`aria-busy="true"`).
- **Responsive Breakpoints:**
  - `>= 1024px (1280px+)`: Side-by-side Evidence Desk + SVG Evidence Threads overlay + wrapped multi-row 6-tab navigation bar.
  - `768px`: Compact split header with wrapping tab navigation and zero horizontal overflow.
  - `360px`: Collapsible `OriginalPane` accordion at top, full-width tabbed workspace below, sticky bottom mobile action bar (`Copy all`, `Edit`), zero horizontal scroll.

---

## 5. Signature Interactions ("The Evidence Desk")

1. **Evidence Threads (Desktop):** Hovering or selecting a row in `ReviewTable` draws a smooth SVG connector line from the row anchor to its exact phrase `<mark>` inside `OriginalPane` (or to a `"Missing Gap"` anchor in the paper margin for `Missing` decisions), softly dimming unrelated highlights. Solid stroke = Confirmed; wavy sinusoidal stroke = Unclear; dashed stroke to margin = Missing.
2. **Gap Markers:** Every unresolved `To be confirmed` slot in `BriefEditor` uses a `1.5px dashed` border and a subtle diagonal hatch background (`45deg` transparent/`--missing-bg` stripes). Typing a user override smoothly transitions the field into a solid, verified-by-user card while retaining a subtle `"Edited manually"` indicator.
3. **Clarity Meter:** Compact segmented meter + ring labeled strictly `"X of Y points settled"` computed exclusively from counts (`confirmed / (confirmed + unclear + missing)`). Never shows an opaque percentage grade.
4. **Analysis Reveal:** Clicking `"Review request"` cascades highlights in reading order across ~600ms total. Automatically bypassed when `prefers-reduced-motion: reduce` is active or when the user enables the `"Skip animation"` toggle.
5. **Question Cards & Message Tones:** Prioritized cards (`P1`, `P2`, `P3`) citing the client's exact quote chip, per-card copy button, `"Mark as asked"` toggle, 8-card initial cap with `"Show all"`, tone switcher (`WhatsApp`, `Email`, `Formal`), and a keyboard-focusable (`tabIndex={0}`) sticky chat-bubble preview footer with `"Copy as message"`.
6. **Requirement DNA Cards & Suggestions:** Every finding gets a stable tracking card (`REQ-XX` / `UNC-XX` / `GAP-XX`) with manual verification statuses and notes. `Feature`/`Deliverable` cards surface common technical decision prompts clearly badged *"Common decisions for this kind of feature. Not stated by the client."* with a one-click `"Add as question"` action.
7. **Area Readiness Radar & Bars:** Compact 6-area hexagon radar SVG + itemized topic drill-down (`Scope`, `Timeline`, `Budget`, `Content & ownership`, `Approval & done`, `Technical & hosting`) powered strictly by settled/partly topic counts with an expandable `"How this is calculated"` explainer.
8. **Client Confirmation Sheet:** Dedicated printable view separating `"What we understood (in your words)"` (`Confirmed` quotes only, never `Unclear` or `Missing`), `"Decisions we need from you"`, sign-off lines, and non-binding draft disclaimer.
9. **Command Palette & Keyboard Shortcuts:** `Ctrl/Cmd+K` opens a `cmdk` palette (`Analyze`, `Load sample`, `Switch tab`, `Copy all`, `Toggle theme`, `Clear`). Pressing `?` opens the shortcut reference dialog.
10. **Live Re-Highlight:** Editing the client text inline and pressing `Ctrl/Cmd+Enter` re-runs the pure engine cleanly and highlights newly settled or open items.
11. **"Why this?", "Teach the desk", "My words", & Comfort Controls:** Every finding row, requirement card, and selected phrase offers an accessible `(i)` `"Why this?"` explainer; users can select text to mark Confirmed/Unclear/Ignore or Demote/Dismiss with Undo; `"My words"` manages a `localStorage`-only personal dictionary; and the header Comfort menu provides 3-step text scaling (`Default` / `Comfort` / `Large`), High Contrast mode, and Reduce Motion with zero horizontal overflow at `360px`.

---

## 6. Print Stylesheet (`@media print`)

- Hides navigation chrome, sample selectors, theme toggles, and interactive buttons.
- Prints the clean Brief + Checklist + Open Questions sheet on white paper with crisp monochrome borders and inline client-quote citations in the margin (`Confirmed` vs `UNRESOLVED: To be confirmed` clearly distinguishable in grayscale).
