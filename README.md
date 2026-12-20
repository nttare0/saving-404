# Saving 404

A local-first app for personal savings goals, a monthly budget, and group circles. Amounts
are in Rwandan francs (RWF). Workspaces are cached on the device and synced to Supabase for
signed-in accounts, so the same data opens on every device. The app starts empty — every
goal, deposit, expense, member, circle, loan, and budget figure is entered by you.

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
- Create as many circles as you need, each with its own ledger and payout order.
- Create a circle, add members inline, and set the contribution and cadence. Use
  **Create & add another** to set up several circles in one pass.
- Member ledgers with paid-to-date, arrears, and rotating payout order.
- Group loans with simple interest, due dates, and recorded repayments.
- Share a circle with a short join code or an invite link. Any signed-in account can join
  without owner approval; joining adds that circle's shared ledger, never your personal data.
- Member counts, ledger edits, and join codes refresh while the app is open, and offline
  edits are queued on the device until the server is reachable again.
- Empty-first: no sample circles, members, or loans. Group money never appears in your
  personal savings total or budget.

### Account and settings
- Email and password sign-in, account creation, and password reset.
- Personal goals, budget, and expenses are readable only by their account, enforced by row-level security.
- A generated profile picture that is unique to each account.
- A required name step after the first sign-in, prefilled from the account email.
- Profile name, contact email, and phone.
- Light, dark, or system theme.
- Reminder preferences, surfaced as alerts in the bell menu.
- Cloud sync status, retry after a failed save, and sign out.
- Export the workspace as JSON, import a backup, or clear the workspace.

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
| Supabase | Auth and workspace sync |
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
    auth/        Auth provider, gate, profile setup, and loading screen
    charts/      Vendored Bklit charts and app wrappers
    common/      Panels, stat cards, progress, avatars, money input
    dialogs/     Goal, category, expense, circle, contribution, loan, repayment
    layout/      Sidebar, top bar, mobile nav, search, notifications, sync banner
    ui/          Vendored shadcn/ui primitives
  lib/           Empty workspace types, formatting, analytics, feature flag, prefs, Supabase
  pages/         Home, savings, budget, group, circles, loans, settings, auth, reset, 404
  store/         Workspace state, local cache, and cloud sync
```

## Starting data

The workspace starts empty: no goals, categories, expenses, deposits, budget figures,
members, circles, or loans. Add your income and limits on **Budget**, create a goal on
**Savings**, and start a circle on **Group saving** when you are ready to save with others.
Clearing data from **Settings → Data → Clear all data** returns to that empty state.

## Accounts and cloud sync

Copy `.env.example` to `.env.local` and fill in the public values from
**Supabase → Project Settings → API**:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Only the publishable/anon key belongs in the frontend. Row-level security limits every
workspace row to the signed-in user. The `workspaces` table stores one JSON document per
account, with `user_id` as the primary key. The schema is in `supabase/schema.sql`.

Without these variables the app keeps working in local-only mode, with no sign-in screen
and data in `localStorage`. With them, a first sign-in uploads the existing local workspace
once, then the cloud copy becomes the source of truth. A per-user cache keeps the last
workspace available if the network is down; failed saves show a banner with a retry action.

Group sharing lives in `public.groups` (the circle ledger and join code) and
`public.group_members` (who can open it). Only members can read a group row, and only
members can call `update_group_data`; join, list, and save go through security-definer
RPCs so a joiner never needs direct table access. The invite link is
`https://your-domain/join/<code>`.

A signed-in account cannot enter the app until it has a profile name. The name field is
prefilled from the email local part (`jane.doe@example.com` becomes `Jane Doe`), so accepting
the suggestion is enough. The generated profile picture is derived from the account id and
stays the same when the name changes.

Configure the Supabase Auth **Site URL** and **Redirect URLs** for the deployed domain and
`http://localhost:5173`, including `/reset-password`. Email confirmation is on by default,
so new accounts must open the confirmation link before signing in.

## Deploy

The build is static. `vercel.json` builds to `dist` and rewrites client-side routes to
`index.html`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project for
Production, Preview, and Development before deploying.
