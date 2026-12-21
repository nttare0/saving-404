import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowDownLeft, ArrowRight, CalendarDays, Coins, PiggyBank, Plus, WalletCards } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { StatCard } from "@/components/common/stat-card"
import { Panel } from "@/components/common/panel"
import { ProgressBar } from "@/components/common/progress-bar"
import { Button } from "@/components/ui/button"
import { SavingsAreaChart } from "@/components/charts/savings-area"
import { GoalDialog } from "@/components/dialogs/goal-dialog"
import { useWorkspace } from "@/store/workspace"
import {
  budgetTotals,
  monthToDateSavings,
  personalTrend,
  usageTone,
  vaultActivity,
  vaultSummary,
} from "@/lib/analytics"
import { formatCompactMoney, formatDate, formatMoney, formatPercent } from "@/lib/format"
import { goalIcon } from "@/lib/goal-icons"
import { cn } from "@/lib/utils"

type Range = "6m" | "12m"

const sourceMeta = {
  "auto-save": { label: "Auto-save", icon: PiggyBank, tone: "bg-primary/10 text-primary" },
  "round-up": { label: "Round-up", icon: Coins, tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  "top-up": { label: "Deposit", icon: Plus, tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  withdrawal: {
    label: "Withdrawal",
    icon: ArrowDownLeft,
    tone: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
  },
} as const

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

export function OverviewPage() {
  const { workspace } = useWorkspace()
  const [range, setRange] = useState<Range>("6m")
  const [addOpen, setAddOpen] = useState(false)
  const [goalTarget, setGoalTarget] = useState<string | undefined>(undefined)

  const vault = vaultSummary(workspace)
  const monthSaved = monthToDateSavings(workspace)
  const budget = budgetTotals(
    workspace.budget.categories,
    workspace.budget.monthlyIncome,
    workspace.budget.savingsTarget,
    monthSaved,
  )
  const budgetPct = (budget.committed / Math.max(1, workspace.budget.monthlyIncome)) * 100
  const hasBudget = workspace.budget.monthlyIncome > 0 || workspace.budget.categories.length > 0
  const trend = useMemo(() => personalTrend(vault.saved, monthSaved), [vault.saved, monthSaved])
  const chartData = range === "6m" ? trend.slice(-6) : trend
  const activity = useMemo(() => vaultActivity(workspace, 5), [workspace])
  const daysLeft = Math.max(
    1,
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() -
      new Date().getDate() +
      1,
  )
  const safeDaily = Math.max(0, budget.remaining / daysLeft)
  const beforeThisMonth = Math.max(0, vault.saved - monthSaved)

  function openAdd(goalId?: string) {
    setGoalTarget(goalId)
    setAddOpen(true)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={formatDate(new Date(), "long")}
        title={
          workspace.profile.firstName
            ? `${greeting()}, ${workspace.profile.firstName}`
            : "Welcome to Saving 404"
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard
          accent
          label="Total saved"
          value={formatMoney(vault.saved)}
          icon={PiggyBank}
          hint={
            workspace.goals.length
              ? `${workspace.goals.length} goals · ${vault.completed} funded`
              : "No goals yet"
          }
        />
        <StatCard
          label="This month"
          value={formatMoney(monthSaved)}
          icon={Coins}
          hint={
            workspace.vault.autoSave
              ? `${formatMoney(workspace.vault.monthlyAmount)} auto-save on the 2nd`
              : "Auto-save is paused"
          }
        />
        <StatCard
          label="Budget left"
          value={formatMoney(budget.remaining)}
          icon={WalletCards}
          delta={`${formatPercent(budgetPct)} committed`}
          deltaTone={budgetPct >= 100 ? "negative" : budgetPct >= 78 ? "neutral" : "positive"}
          hint={
            hasBudget
              ? `${formatMoney(budget.spent)} spent · ${formatMoney(budget.setAside)} set aside`
              : "No budget set up yet"
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Savings balance"
          description="End-of-month balance."
          action={
            <div className="flex rounded-lg border border-border/70 bg-muted/40 p-0.5" role="group" aria-label="Chart range">
              {(["6m", "12m"] as Range[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRange(option)}
                  aria-pressed={range === option}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    range === option
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option === "6m" ? "6M" : "1Y"}
                </button>
              ))}
            </div>
          }
          bodyClassName="pt-2"
        >
          <SavingsAreaChart data={chartData} />
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/60 pt-4 text-sm text-muted-foreground">
            <span className="num">
              This month{" "}
              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                +{formatMoney(monthSaved)}
              </span>
            </span>
            <span className="num">
              Before this month <span className="font-medium text-foreground">{formatMoney(beforeThisMonth)}</span>
            </span>
            <Link to="/vault" className="ml-auto inline-flex items-center gap-1 font-medium text-primary hover:underline">
              View savings <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </Panel>

        <Panel
          title="Budget"
          description={`${formatDate(new Date(), "month")} · ${workspace.budget.framework}`}
          action={
            <Link
              to="/budget"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View budget <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {hasBudget ? (
          <>
          <div className="rounded-md bg-muted/40 p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Left to spend</p>
                <p className="num mt-1 text-[26px] font-semibold tracking-[-0.035em]">{formatMoney(budget.remaining)}</p>
              </div>
              <span className="num pb-0.5 text-xs font-medium text-muted-foreground">
                {formatPercent(budgetPct)} committed
              </span>
            </div>
            <ProgressBar
              value={budgetPct}
              tone={budgetPct >= 100 ? "over" : budgetPct >= 78 ? "warn" : "accent"}
              className="mt-3 h-1.5"
              label="Income committed to spending and savings"
            />
            <div className="mt-2.5 flex justify-between text-xs text-muted-foreground">
              <span>{formatMoney(budget.spent)} spent · {formatMoney(budget.setAside)} saved</span>
              <span className="num">≈ {formatMoney(safeDaily)} / day</span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {(["needs", "wants"] as const).map((bucket) => {
              const bucketData = workspace.budget.categories.filter((item) => item.bucket === bucket)
              const cap = bucketData.reduce((sum, item) => sum + item.cap, 0)
              const spent = bucketData.reduce((sum, item) => sum + item.spent, 0)
              const pct = (spent / Math.max(1, cap)) * 100
              return (
                <div key={bucket}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize text-muted-foreground">{bucket}</span>
                    <span className="num text-foreground">
                      {formatMoney(spent)}{" "}
                      <span className="text-muted-foreground">of {formatMoney(cap)}</span>
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    tone={usageTone(pct)}
                    className="mt-1.5 h-1"
                    label={`${bucket} spending`}
                  />
                </div>
              )
            })}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="capitalize text-muted-foreground">savings</span>
                <span className="num text-foreground">
                  {formatMoney(budget.setAside)}{" "}
                  <span className="text-muted-foreground">of {formatMoney(workspace.budget.savingsTarget)}</span>
                </span>
              </div>
              <ProgressBar
                value={(budget.setAside / Math.max(1, workspace.budget.savingsTarget)) * 100}
                tone={budget.setAside >= workspace.budget.savingsTarget ? "accent" : "ok"}
                className="mt-1.5 h-1"
                label="Savings target progress"
              />
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-primary" />
            {workspace.budget.rolloverMode === "rollover"
              ? `Unspent ${formatMoney(budget.unused)} rolls into next month.`
              : `Unspent ${formatMoney(budget.unused)} moves to savings.`}
          </div>
          </>
          ) : (
            <div className="rounded-md bg-muted/40 p-4">
              <p className="text-sm font-medium">No budget yet</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Add your income and a few limits to see what is left each month.
              </p>
              <Link
                to="/budget"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Set up budget <ArrowRight className="size-3.5" />
              </Link>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Panel
          title="Goals"
          action={
            <Link to="/vault" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              Manage goals <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-2 sm:p-2.5"
        >
          <div className="divide-y divide-border/50">
            {workspace.goals.map((goal) => {
              const Icon = goalIcon(goal.icon)
              const pct = (goal.saved / Math.max(1, goal.target)) * 100
              const done = goal.saved >= goal.target
              return (
                <button
                  key={goal.id}
                  type="button"
                  disabled={done}
                  onClick={() => openAdd(goal.id)}
                  aria-label={done ? `${goal.name} is fully funded` : `Save money toward ${goal.name}`}
                  className="group flex w-full items-center gap-3 rounded-md px-2.5 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                      done
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-border/70 bg-muted/40 text-primary",
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{goal.name}</span>
                      <span className="num shrink-0 text-xs text-muted-foreground">
                        {formatDate(goal.deadline, "short")}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(Math.min(100, pct))}
                        aria-label={`${goal.name} progress`}
                        className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className={cn("block h-full rounded-full", done ? "bar-fill-ok" : "bg-primary")}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </span>
                      <span className="num shrink-0 text-xs text-muted-foreground">
                        {formatCompactMoney(goal.saved)} of {formatCompactMoney(goal.target).replace("RWF ", "")}
                      </span>
                    </span>
                  </span>
                  {done ? (
                    <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Funded
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border/80 bg-card px-2.5 py-1.5 text-xs font-medium text-primary transition-colors group-hover:border-primary/25 group-hover:bg-primary/[0.04]">
                      <Plus className="size-3.5" />
                      Save
                    </span>
                  )}
                </button>
              )
            })}
            {workspace.goals.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="text-sm font-medium">No goals yet</p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Create a goal to start saving toward something.
                </p>
                <Link
                  to="/vault"
                  className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-md bg-primary-solid px-4 text-sm font-medium text-primary-solid-foreground transition-colors hover:bg-primary-solid-hover"
                >
                  New goal <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : null}
          </div>
        </Panel>

        <Panel
          title="Recent activity"
          action={
            <Link
              to="/vault"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-2 sm:p-2.5"
        >
          <div className="divide-y divide-border/50">
            {activity.map((item) => {
              const meta = sourceMeta[item.source]
              const Icon = meta.icon
              return (
                <div key={item.id} className="flex items-center gap-3 px-2.5 py-2.5">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", meta.tone)}>
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.goalName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {meta.label} · {formatDate(item.date)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "num text-sm font-medium",
                      item.direction === "in"
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-rose-600 dark:text-rose-300",
                    )}
                  >
                    {item.direction === "in" ? "+" : "−"}
                    {formatMoney(item.amount)}
                  </span>
                </div>
              )
            })}
          </div>
          {activity.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm font-medium">No savings yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Save once and it will show up here.
              </p>
            </div>
          ) : null}
        </Panel>
      </div>

      <GoalDialog open={addOpen} onOpenChange={setAddOpen} defaultGoalId={goalTarget} />
    </div>
  )
}
