# Saving 404 — improvement backlog

Current build: `0.6.0` (separate personal and group saving). Ordered by user impact, not by
how easy it is to build. Effort is rough: **S** under half a day, **M** about a day, **L**
more than a day. **P0** = correctness or trust, **P1** = core flow, **P2** = polish.

0.5.0 removed all seeded demo records: there are no sample goals, deposits, expenses,
members, circles, loans, or budget figures. The workspace starts empty and a new storage
key prevents old demo data from loading. 0.6.0 brought group saving back as its own area:
circles, contributions, payouts, and loans no longer share navigation or totals with
personal savings and the budget.

## Status in 0.4.0–0.6.0

| # | Item | Status |
| --- | --- | --- |
| 1 | One ledger for savings and budget | **Done** — `budget.savingsTarget` plus `vaultLog` drives “set aside”; legacy savings categories are folded into the target on load. |
| 2 | Real goal management | **Done** — create, rename, retarget, change date/icon, withdraw, delete when empty. |
| 3 | Full savings activity log | **Done** — `/vault` panel with source filters and Home “View all”. |
| 4 | Spending vs money set aside | **Done** — `budgetTotals` returns `spent`, `setAside`, and `committed`; a met savings target is complete, not over. |
| 5 | One primary Save money action | **Done** — page-header duplicates removed; top bar + mobile FAB remain. |
| 6 | Actionable leftovers | **Done** — Apply leftovers with confirmation; persisted per month via `lastSweep`. |
| 7 | Allow a withdrawal | **Done** — validated against `goal.saved`, recorded as a signed withdrawal entry. |
| 8 | Store expenses | **Done** — expense ledger with edit, delete, undo, and seeded records. |
| 9 | Settings discoverability | **Done (light)** — native title and screen-reader label on the profile gear. |
| 10 | Sidebar middle | **Done** — compact Next goal block, no extra summary card. |
| 11 | Wider search | **Done** — categories, deposits, expenses, and settings sections. |
| 12 | Honest reminder copy | **Done** — descriptions match the bell menu; the digest alert now ships. |
| 13 | Import next to export | **Done** — validated JSON import with a clear error path. |
| 14 | Accessibility and small-screen pass | **Partial** — code-level review only; this sandbox has no browser, so chart keyboard behaviour, dark contrast, and 320px still need a device check. |
| 15 | Separate personal and group saving | **Done** — Personal (Home, Savings, Budget) and Group (Group saving, Circles, Loans) are distinct nav areas with separate summaries, actions, and empty states. |
| 16 | Empty-first group workspace | **Done** — no sample circles, members, loans, contributions, or payouts; the group area starts at zero. |
| 17 | Real group setup | **Done** — members are added inline from the circle dialog; no hardcoded owner or member IDs. |

Verified with `npx tsc -b`, `npm run build`, and server-render smoke tests on both an empty
workspace and a workspace with a test circle. Home, Savings, Budget, Settings, Group saving,
Circles, Loans, and Circle detail render without sample names or seeded records.

## Do first

### 1. Make savings and the budget one ledger — P0 · M
**Problem:** Deposits update `goals` and `vaultLog` only. The budget's “Savings deposits”
and “Emergency fund” rows are fixed demo categories that never move. Right now Home says
**RWF 340,000 saved this month**, while Budget says **RWF 310,000 used** in the savings
bucket. They describe the same money with two numbers.

**Change:** Make a deposit update one savings figure that both surfaces read, or map the
budget savings rows to real goals. Remove the duplicate “Emergency fund” category or give
it a distinct purpose.

**Why:** Two balances for the same money is the quickest way to lose trust in a finance app.

### 2. Add real goal management — P0 · M
**Problem:** The Savings page says “Set targets”, but the only goal dialog is for deposits.
There is no new goal, edit, archive, or delete. `workspace.tsx` only exposes `addToGoal`.

**Change:** Add **New goal** to the page/section header, plus edit and archive actions on
each goal row. Store `addGoal`, `updateGoal`, and `removeGoal`; disable delete when money is
saved and offer archive instead.

**Why:** A savings app where the user cannot create their own goal is still a demo, not a
product.

### 3. Add the full savings activity log — P0 · S
**Problem:** README promises “a log of every deposit, auto-save, and round-up”, but the
Savings page has no log. Home shows only the last five deposits, with no way to see the rest.

**Change:** Add an Activity panel or `/vault` view with date, goal, source, and
amount, plus a source filter. Add **View all** to Home’s Recent deposits.

**Why:** The code already stores the data; the missing screen is the gap.

### 4. Separate spending from money set aside — P1 · S
**Problem:** `budgetTotals.spent` adds every bucket, including savings. “Spent RWF 1,400,300”
therefore includes **RWF 310,000 moved to savings**. A fully funded savings row shows
“Limit reached” with the same red/amber tone as overspending.

**Change:** Return `spent` and `setAside` separately. Use “Spent” for needs/wants and “Set
aside” for savings, or call the combined number “Used”. Treat 100% in the savings bucket as
complete, not over.

**Why:** Saving money should not look like a budget failure.

## Next

### 5. Keep one primary **Save money** action — P1 · S
**Problem:** On Home and Savings, the page header button duplicates the global top-bar
button on desktop, and duplicates the floating Save button on phones.

**Change:** Keep the top-bar button plus mobile FAB, or keep the contextual page button and
remove the global one. One primary action per screen.

### 6. Make leftovers actionable — P1 · M
**Problem:** The Leftovers panel has a toggle and a projected amount, but no button. When
auto-apply is off, the copy says “Apply it when the month closes” and nothing lets you do so.

**Change:** Add **Apply leftovers** with a confirmation, and actually move the amount to the
next month or to savings. If this is demo-only for now, say that in the panel.

### 7. Allow a withdrawal — P1 · M
**Problem:** Money can only go into a goal. There is no way to correct a deposit or take
money back out.

**Change:** Add Withdraw to the goal action menu or deposit dialog. Validate against
`goal.saved`, write a `withdrawal` entry, and reduce the goal.

### 8. Store expenses, not just category totals — P1 · L
**Problem:** “Add expense” increases `category.spent`, but no expense record is kept. A
mistake cannot be edited or deleted, and there is no recent-expenses list.

**Change:** Add a small expense ledger per category/month and an edit/delete path. Keep the
aggregate for fast totals.

## Polish

### 9. Make Settings obvious in the sidebar — P2 · S
The gear on the profile row is the only desktop Settings affordance now. Add a tooltip/label
on hover, or restore a small “Settings” row above the profile if testing shows people miss it.

### 10. Decide what belongs in the sidebar’s middle — P2 · S
With the budget card pinned to the bottom, there is a large gap between Budget and the card
on tall screens. Either keep it deliberately empty, or add one genuinely useful block such
as **Next goal** progress. Do not add another summary card just to fill the space.

### 11. Extend search beyond pages and goals — P2 · M
Search currently returns navigation entries and goals. Categories, recent deposits, and
settings sections are not searchable.

### 12. Make reminder copy match what ships — P2 · S/M
“Monthly money digest” and the reminder toggles do not produce notifications in this demo.
Either implement a local “what’s due” list or label these as saved preferences only.

### 13. Add import next to export — P2 · S
Settings can export the workspace as JSON but cannot restore it. Add import with schema
validation, so a backup is actually useful.

### 14. Accessibility and small-screen pass — P2 · M
- Check the area chart is usable without a pointer: keyboard focus on points and a readable
  summary, not only hover tooltips.
- Verify dark-mode contrast on the new tinted sidebar states.
- Check 320px with a real device for the two Budget header buttons and the goal sheet.

## Keep

These are working and should not be refactored back into noise:

- Flat surfaces, borders instead of card shadows.
- The 12/13/14/15/18+ type scale; only mobile tab labels are 11px.
- Three stats per page, not four.
- Short panel titles and factual copy.
- Sidebar structure: a Personal section (Home, Savings, Budget) and a Group section (Group
  saving, Circles, Loans); the bottom summary switches between budget and group totals;
  Settings stays with the profile.
- Bottom sheets with 44px+ actions and no autofocus.
- RWF / francs and “savings”, “limit”, and “deposit” language.
