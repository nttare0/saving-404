# Saving 404

A local-first app for personal savings goals, a monthly budget, and group circles. Amounts
are in Rwandan francs (RWF). Everything is stored in `localStorage`; nothing is sent to a
server. The app starts empty — every goal, deposit, expense, member, circle, loan, and
budget figure is entered by you.

## Features

### Home
- Personal total saved, savings this month, and money left in the budget.
- Savings balance chart for the last 6 or 12 months.
- Budget summary by needs, wants, and the monthly savings target.
- Goal progress and recent activity, with a link to the full log.

### Savings
- Personal goals you can create, rename, retarget, and delete.
- A two-step **Save money** flow: enter an amount, choose a goal.
- Quick amounts and a number pad on mobile.
- Withdraw from a goal, validated against what is saved.
- Monthly auto-save, round-ups, and a projected finish date for each goal.
- A full activity log with source filters: deposits, auto-save, round-ups, and withdrawals.

### Budget
- 50/30/20 and zero-based methods, switchable at any time.
- Category limits with green, amber, and red progress states.
- Add a category with a bucket, icon, and monthly limit.
- Add an expense, preview its effect, then edit or remove it from the ledger.
- Unused money either rolls into next month or moves to savings, with a manual apply step.
- Income, allocated, unallocated, and a monthly savings target.
- Savings deposits counted separately from spending.

### Group saving
- A separate group area for circles, contributions, payouts, and loans.
- Create a circle, add members inline, and set the contribution and cadence.
- Member ledgers with paid-to-date, arrears, and rotating payout order.
- Group loans with simple interest, due dates, and recorded repayments.
- Empty-first: no sample circles, members, or loans. Group money never appears in your
  personal savings total or budget.

### Settings
- Profile name, phone, and email.
- Light, dark, or system theme.
- Reminder preferences, surfaced as alerts in the bell menu.
- Export the workspace as JSON, import a backup, or clear local data.

## Personal and group stay separate

The sidebar and mobile nav split the app into two areas:

- **Personal** — Home, Savings, and Budget. Goals, deposits, spending limits, and the
  personal savings total.
- **Group** — Group saving, Circles, and Loans. Circle pots, member ledgers, rotating
  payouts, arrears, and group lending.

Group loans can only be lent from a circle, so personal savings are never used to fund
them. On group screens the primary action becomes **New circle**, the mobile button becomes
**Circle**, and the sidebar summary shows group totals instead of the personal budget.

`src/lib/features.ts` holds one switch:

```ts
export const GROUP_SAVING_ENABLED = true
```

Set it to `false` to hide the group area again. Group routes then redirect home and are
omitted from navigation, search, notices, and summary cards.

## Stack

| Tool | Role |
| --- | --- |
| Vite 7 + React 19 + TypeScript | App shell and build |
| Tailwind CSS v4 | Theme tokens and utilities |
| shadcn/ui + Radix | Accessible primitives |
| Bklit + D3 | Area, bar, and ring charts |
| React Router 7 | Client-side routing |
| Sonner | Toasts |
| Lucide | Icons |

## Commands

```bash
npm install
npm run dev       # http://localhost:5173, bound to 0.0.0.0
npm run typecheck
npm run build
npm run preview
```

## Structure

```text
src/
  components/
    charts/      Vendored Bklit charts and app wrappers
    common/      Panels, stat cards, progress, avatars, money input
    dialogs/     Goal, category, expense, circle, contribution, loan, repayment
    layout/      Sidebar, top bar, mobile nav, search, notifications, theme
    ui/          Vendored shadcn/ui primitives
  lib/           Empty workspace types, formatting, analytics, feature flag, prefs
  pages/         Home, savings, budget, group, circles, loans, settings, 404
  store/         Persisted workspace reducer and actions
```

## Starting data

The workspace starts empty: no goals, categories, expenses, deposits, budget figures,
members, circles, or loans. Add your income and limits on **Budget**, create a goal on
**Savings**, and start a circle on **Group saving** when you are ready to save with others.
Clearing data from **Settings → Data → Clear all data** returns to that empty state.

## Deploy

The build is static. `vercel.json` builds to `dist` and rewrites client-side routes to
`index.html`.
