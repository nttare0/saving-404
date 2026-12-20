# Saving 404 — slop audit and fixes

**Audited:** production build `b207e28` at `saving-404.vercel.app`, then the resulting
branch build.
**Scale:** 1–10 per surface. 10 is plain, specific, and easy to use; 1 is generic
AI-dashboard filler.
**Rule used:** if a line of copy could appear in any finance app, or a visual effect
carried no information, it counted as slop.

## Scorecard

| Surface | Before | After | What was dragging it down |
| --- | ---: | ---: | --- |
| Home / Overview | 5.5 | 8.5 | Four competing stat cards, generic greeting copy, decorative panel labels (“Latest”), mixed 9.5–12.5px type. |
| Savings | 6.5 | 8.5 | Good flow, but poetic headlines (“A small, steady habit beats a big maybe.”), a 32/36px number with no hierarchy, and too many separators. |
| Budget | 5.5 | 8.0 | Four stats, “Available” instead of a concrete label, misleading 50/30/20 target line in zero-based mode, busy bucket headers. |
| Settings | 4.0 | 8.0 | Marketing copy in a settings screen (“Tune how Saving 404 looks, how it nudges you…”), 9.5/10.5px labels, a whole “About” card of filler. |
| App shell, sidebar, top bar | 6.0 | 9.0 | Logo tagline (“Money, on purpose”), noisy breadcrumb, eyebrow caps everywhere, 10px nav labels, layered shadows, empty space in the sidebar. |
| Dialogs and mobile sheets | 6.0 | 8.0 | Uppercase micro-labels, 10.5px quick amounts, cramped four-column targets, auto-focused inputs fighting the sheet animation. |
| Empty, error, and notification states | 5.0 | 8.0 | “This page wandered off”, “Worth a look”, “Nothing needs a decision today”. |
| Mobile at 320px | 6.5 | 8.5 | Three stat cards squeezed at 640px, 10px tab labels, four-column amount chips, two header buttons that wrapped. |
| Type system | 3.5 | 8.0 | Nineteen arbitrary sizes between 9px and 17px; most body copy below 12px. |
| Color and surfaces | 4.0 | 8.5 | Violet radial wash, gradient stat accents, gradient progress bars, shadows on every card. |
| Product copy | 4.5 | 8.5 | Calm/quiet/steady language, decorative subtitles, “top-up”, “vault”, generic reassurance. |
| README and page metadata | 3.0 | 8.0 | “A calm workspace…”, “restrained, spacious product language”, title “Save on purpose”. |
| **Overall** | **5.1** | **8.4** |  |

## What changed, surface by surface

### Home / Overview — 5.5 → 8.5
- Replaced four uneven stat cards with three shared `StatCard`s: **Total saved**, **This
  month**, **Budget left**. “My savings” became “Total saved”; “Saved this month” became
  “This month”; “Still to save” moved to the Savings page where it belongs.
- Removed the generic header description (“A calm view of your savings…”) instead of
  rewriting it with more filler. The date, greeting, and three numbers already orient you.
- Panel titles are now concrete: **Savings balance**, **Budget**, **Goals**, **Recent
  deposits**. Removed “Your”, “This month’s plan”, the “Latest” label, and decorative
  subtitles.
- “Last month” was factually wrong on a balance chart; it now says **Before this month**.
- Fixed “RWF X of money left rolls into next month” to “Unspent RWF X rolls into next
  month.”
- Replaced the `Vault` icon with a piggy bank for savings.

### Savings — 6.5 → 8.5
- Removed the tagline block and the oversized 36px hero. The page title, total, and one
  progress bar now do the work.
- Goal rows show four useful facts only: name, percent, pace per month, saved of target,
  deadline. Removed extra explanatory copy.
- Auto-save summary now shows **Paused** instead of a misleading monthly amount when
  auto-save is off.
- The auto-save submit button says **Update**, not a second ambiguous **Save**.
- Removed the double border between panel header and body; goal cards use one border and
  no shadow.

### Budget — 5.5 → 8.0
- Three stats instead of four: **Monthly income**, **Spent**, **Left to spend**. “Available”
  was too vague.
- In zero-based mode the bucket header no longer shows a 50/30/20 target that does not
  apply; it shows the category count instead.
- Bucket descriptions are short and factual: “Housing, food, transport and bills.”,
  “Optional spending and extras.”, “Money set aside for later.”
- Removed the decorative tinted plan banner and summary borders. The method toggle,
  allocated/income strip, and category rows are flat panels.
- Mobile header buttons were padded down to keep **Add category** and **Add expense** on
  one line at 320px.
- Toggle feedback is plain: “Automatic leftovers on/off”, not “Leftovers will wait for
  you”.

### Settings — 4.0 → 8.0
- Rewrote the page around four real jobs: **Profile**, **Appearance**, **Notifications**,
  **Data**.
- Deleted the “About” card entirely. Version and location now sit in one muted line.
- Removed “Gentle reminders, never a nag.”, “Bright and airy”, “Easy on the eyes”, and
  “Tune how Saving 404 looks, how it nudges you…”.
- Theme cards keep the preview but drop the marketing descriptions. “System” explains
  itself with “Following your device (light).”
- Data panel states exactly what is stored, what export does, and what reset does. Reset
  confirmation is “Confirm reset”, not “Click again”.
- Form labels are 14px; descriptions are 12px; no 9.5/10.5px labels remain.

### App shell, sidebar, top bar — 6.0 → 9.0
- Removed the logo tagline **“Money, on purpose”** and the footer tagline **“steady
  saving, without the noise.”** The mark, wordmark, and a factual footer (“Saving 404 ·
  demo”, “Kigali · RWF”) are enough.
- Replaced the “Saving › Budget” breadcrumb with just the current page name.
- Sidebar group labels are gone. With only four destinations, “Money” and “Account” were
  overhead; the primary list is Home, Savings, and Budget.
- The month’s budget summary is pinned to the bottom of the sidebar as one clickable card:
  amount left, percent used, progress, and amount spent.
- Settings moved to the profile row at the bottom, marked by a gear. That removes the
  duplicate settings destination and the dead “help” block.
- Active nav is a soft primary tint with a semibold label. Removed the ring, shadow, and
  left rail that were doing the same job three times.
- Mobile tabs are 11px (the minimum for five tabs at 320px); no other visible label is
  below 12px.
- Search and notification menus use sentence case. “Worth a look” is now **Alerts**;
  “You are all clear. Nothing needs a decision today.” is now **No alerts.**

### Dialogs and sheets — 6.0 → 8.0
- Removed uppercase tracking from “Amount to save” and “You are saving”.
- Quick amounts are 2×2 on phones instead of four cramped columns, with 44px targets.
- Removed `autoFocus` from the goal and category sheets so the keyboard does not cover the
  sheet before it finishes opening.
- Sheet headers are borderless; sticky footers keep one top border.
- Category bucket copy: “Fun, extras and the occasional treat.” → “Optional spending, not
  essentials.”
- Dialog titles are 18px; descriptions 14px; no 10.5px labels.

### Error and empty states — 5.0 → 8.0
- “This page wandered off” → **Page not found**.
- Removed “Your savings, goals and budget are still right where you left them.”
- Replaced the bordered, shadowed card with a plain bordered panel and a 404 label.

### Type, color, and surfaces — 3.5/4.0 → 8.0/8.5
- Removed the violet radial wash. The canvas is one flat background.
- Removed all shadows from panels, stat cards, and page cards. Borders do the separation.
- Stat-card accent is a flat 3.5% violet tint, not a gradient.
- Progress bars are solid green/amber/red, not three-stop gradients.
- Panel headers have no divider; body padding is 16px on phones, 20px on desktop.
- Replaced 9–11.5px type with a 12/13/14/15/18+ scale. The only 11px labels left are the
  five mobile tab labels.
- Deleted unused CSS utilities `surface`, `hairline`, and `dotted-rule`.

### README and metadata — 3.0 → 8.0
- README now documents features, commands, structure, and the group-saving flag without
  design-school adjectives.
- Page title: “Saving 404 — Save on purpose” → **“Saving 404 — Personal savings and
  budget”**.
- Meta description now says what the app does in RWF, not how calm it feels.

## Copy before → after

| Before | After |
| --- | --- |
| A calm view of your savings, your goals and this month's plan. | *(removed; date, greeting and stats carry it)* |
| My savings | Total saved |
| Saved this month | This month |
| Left to spend | Budget left |
| This month's plan · 50/30/20 budgeting | Budget · Nov 2026 · 50/30/20 |
| Give every goal its own finish line. | *(removed)* |
| Recent activity / Latest | Recent deposits |
| A small, steady habit beats a big maybe. | *(removed)* |
| Money, on purpose | *(removed from logo)* |
| Saving 404 — steady saving, without the noise. | Saving 404 · demo |
| Tune how Saving 404 looks, how it nudges you… | Profile, appearance, notifications, and local data. |
| Gentle reminders, never a nag. | *(removed)* |
| Bright and airy / Easy on the eyes | Light / Dark |
| Worth a look | Alerts |
| You are all clear. Nothing needs a decision today. | No alerts. |
| Fun, extras and the occasional treat. | Optional spending, not essentials. |
| Available | Left to spend |
| Up to / cap | Limit |
| Top-up | Deposit |
| This page wandered off | Page not found |
| A calm workspace for individual saving… | A front-end demo for personal savings goals and a monthly budget. |

## Mobile check (320px)

- Stat grids stay one column below `md`; three cards never squeeze into 640px.
- Budget header buttons fit on one row with tightened padding.
- Amount chips are two columns; keypad and sheet actions stay at 44–48px.
- Bottom bar leaves space for the safe area; main content and footer clear the fixed nav.
- No dialog relies on hover. Desktop-only edit affordances also appear on keyboard focus.

## Deliberately left alone

- The area chart's soft fill gradient: it encodes the series and fades to zero.
- The 11px mobile tab labels: five tabs at 320px need the smaller label; icons remain 20px.
- The “System” theme preview split: it explains the setting, not decoration.
- The greeting on Home: it is the only personal line on the page and does not replace data.
- Group saving remains off (`GROUP_SAVING_ENABLED = false`); hidden circle and loan screens
  were not redesigned because they are not part of the shipped interface.
