# Saving 404

A front-end demo for personal savings goals and a monthly budget. Amounts are in Rwandan
francs (RWF). Everything is stored in `localStorage`; nothing is sent to a server.

## Features

### Home
- Total saved, savings this month, and money left in the budget.
- Savings balance chart for the last 6 or 12 months.
- Budget summary by needs, wants, and savings.
- Goal progress and the five most recent deposits.

### Savings
- Personal goals with a target, deadline, and progress.
- A two-step **Save money** flow: enter an amount, choose a goal.
- Quick amounts and a number pad on mobile.
- Monthly auto-save, round-ups, and a projected finish date for each goal.
- A log of every deposit, auto-save, and round-up.

### Budget
- 50/30/20 and zero-based methods, switchable at any time.
- Category limits with green, amber, and red progress states.
- Add a category with a bucket, icon, and monthly limit.
- Add an expense and preview how it affects that category's limit.
- Unused money either rolls into next month or moves to savings.
- Income, allocated, and unallocated totals.

### Settings
- Profile name, phone, and email.
- Light, dark, or system theme.
- Reminder preferences.
- Export the workspace as JSON, or reset to the demo data.

## Group saving is disabled

Circles, contributions, payouts, loans, interest, and arrears remain in the codebase and
seed data, but they are not reachable from the interface.

`src/lib/features.ts` holds one switch:

```ts
export const GROUP_SAVING_ENABLED = false
```

With the flag off, group routes redirect home and are omitted from navigation, search,
notifications, and summary cards. Set it to `true` to restore the circles and loans
screens. Their components and data are unchanged.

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
    dialogs/     Goal, category, expense (plus disabled group dialogs)
    layout/      Sidebar, top bar, mobile nav, search, notifications, theme
    ui/          Vendored shadcn/ui primitives
  lib/           Seed data, formatting, analytics, feature flag, reminder prefs
  pages/         Home, savings, budget, settings, 404 (plus disabled group pages)
  store/         Persisted workspace reducer and actions
```

## Demo data

Three personal goals, ten budget categories, and six savings deposits. Reset from
**Settings → Data → Reset demo data**.

## Deploy

The build is static. `vercel.json` builds to `dist` and rewrites client-side routes to
`index.html`.
