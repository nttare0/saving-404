import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ArrowDownLeft, CalendarClock, Coins, Pencil, PiggyBank, Plus } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { ProgressBar } from "@/components/common/progress-bar"
import { MoneyInput } from "@/components/common/money-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { SavingsAreaChart } from "@/components/charts/savings-area"
import { GoalDialog } from "@/components/dialogs/goal-dialog"
import { GoalFormDialog } from "@/components/dialogs/goal-form-dialog"
import { useWorkspace } from "@/store/workspace"
import { monthToDateSavings, personalTrend, vaultActivity } from "@/lib/analytics"
import { daysBetween, formatDate, formatMoney } from "@/lib/format"
import { goalIcon } from "@/lib/goal-icons"
import type { Goal } from "@/lib/data"
import { cn } from "@/lib/utils"

type ActivityFilter = "all" | "top-up" | "auto-save" | "round-up" | "withdrawal"

const activityFilters: { id: ActivityFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "top-up", label: "Deposits" },
  { id: "auto-save", label: "Auto-save" },
  { id: "round-up", label: "Round-ups" },
  { id: "withdrawal", label: "Withdrawals" },
]

const activityMeta = {
  "auto-save": { label: "Auto-save", icon: PiggyBank, tone: "bg-primary/10 text-primary" },
  "round-up": {
    label: "Round-up",
    icon: Coins,
    tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  "top-up": {
    label: "Deposit",
    icon: Plus,
    tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  withdrawal: {
    label: "Withdrawal",
    icon: ArrowDownLeft,
    tone: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
  },
} as const

export function VaultPage() {
  const { workspace, updateVault } = useWorkspace()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [goalId, setGoalId] = useState<string | undefined>()
  const [formOpen, setFormOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | undefined>()
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all")
  const [monthlyDraft, setMonthlyDraft] = useState<number | "">(workspace.vault.monthlyAmount)

  const personal = workspace.goals.reduce((sum, goal) => sum + goal.saved, 0)
  const targetTotal = workspace.goals.reduce((sum, goal) => sum + goal.target, 0)
  const remaining = Math.max(0, targetTotal - personal)
  const overall = (personal / Math.max(1, targetTotal)) * 100
  const completed = workspace.goals.filter((goal) => goal.saved >= goal.target).length
  const thisMonth = monthToDateSavings(workspace)
  const trend = useMemo(() => personalTrend(personal, thisMonth), [personal, thisMonth])
  const activity = useMemo(
    () =>
      vaultActivity(workspace, 100).filter(
        (entry) => activityFilter === "all" || entry.source === activityFilter,
      ),
    [workspace, activityFilter],
  )
  const monthly = workspace.vault.autoSave ? workspace.vault.monthlyAmount : 0
  const monthsToFinish = monthly > 0 ? Math.ceil(remaining / monthly) : 0
  const projection = new Date()
  projection.setMonth(projection.getMonth() + monthsToFinish)

  function openGoal(id?: string) {
    setGoalId(id)
    setDialogOpen(true)
  }

  function openGoalForm(goal?: Goal) {
    setEditingGoal(goal)
    setFormOpen(true)
  }

  function saveMonthly() {
    if (typeof monthlyDraft !== "number" || monthlyDraft < 0) return
    updateVault({ monthlyAmount: monthlyDraft })
    toast.success("Auto-save updated", { description: `${formatMoney(monthlyDraft)} per month from now on.` })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Savings"
        description="Set targets, track each goal, and automate a monthly deposit."
        actions={
          <Button
            variant="outline"
            className="h-10 gap-1.5 rounded-lg sm:h-9"
            onClick={() => openGoalForm()}
          >
            <Plus className="size-4" />
            New goal
          </Button>
        }
      />

      <section className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Total saved</p>
            <p className="num mt-1 text-[28px] font-semibold leading-none tracking-[-0.04em] sm:text-[32px]">
              {formatMoney(personal)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {workspace.goals.length
                ? `of ${formatMoney(targetTotal)} across ${workspace.goals.length} goals · ${completed} funded`
                : "No goals yet. Create one to start saving."}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:gap-10">
            <div>
              <dt className="text-xs text-muted-foreground">Still to save</dt>
              <dd className="num mt-0.5 text-[15px] font-medium">{formatMoney(remaining)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Auto-save</dt>
              <dd className="num mt-0.5 text-[15px] font-medium">
                {workspace.vault.autoSave ? (
                  <>
                    {formatMoney(workspace.vault.monthlyAmount)}
                    <span className="text-xs font-normal text-muted-foreground"> / month</span>
                  </>
                ) : (
                  "Paused"
                )}
              </dd>
            </div>
          </dl>
        </div>
        <ProgressBar value={overall} className="mt-5 h-1.5" label="All goals progress" />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel
          title="Goals"
          action={
            <span className="num text-xs text-muted-foreground">
              {workspace.goals.length} goals · {Math.round(overall)}% funded
            </span>
          }
          bodyClassName="p-2 sm:p-2.5"
        >
          <div className="space-y-2">
            {workspace.goals.map((goal) => {
              const pct = (goal.saved / Math.max(1, goal.target)) * 100
              const Icon = goalIcon(goal.icon)
              const days = daysBetween(new Date(), new Date(goal.deadline))
              const monthsLeft = Math.max(1, Math.ceil(days / 30))
              const pace = Math.max(0, (goal.target - goal.saved) / monthsLeft)
              const done = goal.saved >= goal.target
              return (
                <div key={goal.id} className="rounded-xl border border-border/70 bg-card p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg border",
                        done
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-primary/15 bg-primary/[0.07] text-primary",
                      )}
                    >
                      <Icon className="size-[18px]" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <div className="flex min-w-0 items-baseline gap-2">
                          <h3 className="truncate text-sm font-medium">{goal.name}</h3>
                          <span className="num text-xs text-muted-foreground">{Math.round(pct)}%</span>
                        </div>
                        <p className="num text-xs text-muted-foreground">
                          {done ? "Funded" : `${formatMoney(pace)} / month`}
                        </p>
                      </div>

                      <p className="num mt-1.5 text-[18px] font-semibold tracking-[-0.02em]">
                        {formatMoney(goal.saved)}
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                          of {formatMoney(goal.target)}
                        </span>
                      </p>

                      <ProgressBar
                        value={pct}
                        tone={done ? "ok" : "accent"}
                        className="mt-2.5 h-1.5"
                        label={`${goal.name} progress`}
                      />

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarClock className="size-3.5" />
                          {formatDate(goal.deadline, "long")}
                          {days >= 0 ? ` · ${days} days left` : " · past due"}
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:size-9"
                            onClick={() => openGoalForm(goal)}
                            aria-label={`Edit ${goal.name}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-10 gap-1 rounded-lg px-3 text-xs text-primary hover:border-primary/25 hover:bg-primary/[0.04] hover:text-primary sm:h-9"
                            onClick={() => openGoal(goal.id)}
                            disabled={done}
                          >
                            <Plus className="size-3.5" />
                            Save
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
            {workspace.goals.length === 0 ? (
              <div className="px-2 py-8 text-center">
                <p className="text-sm font-medium">No goals yet</p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Create a goal, then save toward it.
                </p>
                <Button
                  variant="outline"
                  className="mt-3 h-10 rounded-lg"
                  onClick={() => openGoalForm()}
                >
                  <Plus className="size-4" />
                  New goal
                </Button>
              </div>
            ) : null}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Savings balance" bodyClassName="px-2 pb-3 pt-4 sm:px-3">
            <SavingsAreaChart data={trend} seriesLabel="Savings" />
          </Panel>

          <Panel title="Auto-save">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Label htmlFor="auto-save-vault" className="text-sm font-medium">
                  Save every month
                </Label>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Transfers on the 2nd of each month.
                </p>
              </div>
              <Switch
                id="auto-save-vault"
                checked={workspace.vault.autoSave}
                onCheckedChange={(checked) => {
                  updateVault({ autoSave: checked })
                  toast.success(checked ? "Auto-save is on" : "Auto-save paused")
                }}
                aria-label="Automatically save every month"
              />
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="auto-save-amount">
                Monthly amount
              </Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <MoneyInput
                    id="auto-save-amount"
                    value={monthlyDraft}
                    onValueChange={setMonthlyDraft}
                    disabled={!workspace.vault.autoSave}
                  />
                </div>
                <Button
                  variant="outline"
                  className="h-11 rounded-lg"
                  onClick={saveMonthly}
                  disabled={
                    !workspace.vault.autoSave ||
                    typeof monthlyDraft !== "number" ||
                    monthlyDraft === workspace.vault.monthlyAmount
                  }
                >
                  Update
                </Button>
              </div>
            </div>

            <div className="mt-4 flex items-start justify-between gap-3 border-t border-border/60 pt-3.5">
              <div>
                <Label htmlFor="round-up" className="text-sm font-medium">
                  Round up purchases
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Save the difference between the price and the next thousand.
                </p>
              </div>
              <Switch
                id="round-up"
                checked={workspace.vault.roundUp}
                onCheckedChange={(checked) => updateVault({ roundUp: checked })}
                aria-label="Round up purchases into savings"
              />
            </div>

            <div className="mt-4 rounded-lg bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">
                {monthly > 0 ? "Projected finish" : "Projection paused"}
              </p>
              <p className="mt-1">
                {monthly > 0
                  ? `At ${formatMoney(monthly)} a month, all goals are funded around ${formatDate(projection, "long")}.`
                  : "Turn auto-save on to see when all goals will be funded."}
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        title="Activity"
        description="Every deposit and withdrawal, newest first."
        action={
          <div className="no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto px-1" role="group" aria-label="Filter activity">
            {activityFilters.map((filter) => {
              const selected = activityFilter === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActivityFilter(filter.id)}
                  className={cn(
                    "h-9 shrink-0 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    selected
                      ? "border-primary/25 bg-primary/[0.07] text-primary"
                      : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        }
        bodyClassName="p-2 sm:p-2.5"
      >
        {activity.length > 0 ? (
          <div className="divide-y divide-border/50">
            {activity.map((item) => {
              const meta = activityMeta[item.source]
              const Icon = meta.icon
              return (
                <div key={item.id} className="flex items-center gap-3 px-1 py-3 sm:px-2">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", meta.tone)}>
                    <Icon className="size-4" />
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
        ) : (
          <div className="px-3 py-10 text-center">
            <p className="text-sm font-medium">Nothing here yet</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {activityFilter === "all"
                ? "Save once and it will show up here."
                : "No entries match this filter."}
            </p>
          </div>
        )}
      </Panel>

      <GoalDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultGoalId={goalId} />
      <GoalFormDialog open={formOpen} onOpenChange={setFormOpen} goal={editingGoal} />
    </div>
  )
}
