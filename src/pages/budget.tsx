import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { ArrowRight, CalendarDays, Check, Pencil, PiggyBank, Plus, ReceiptText, RotateCcw, Trash2, Wallet } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { ProgressBar } from "@/components/common/progress-bar"
import { StatCard } from "@/components/common/stat-card"
import { MoneyInput } from "@/components/common/money-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { CategoryDialog } from "@/components/dialogs/category-dialog"
import { ExpenseDialog } from "@/components/dialogs/expense-dialog"
import { useWorkspace } from "@/store/workspace"
import { budgetTotals, bucketTotals, monthToDateSavings, savingsByGoal, usageTone } from "@/lib/analytics"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import { categoryIcons } from "@/lib/category-icons"
import { goalIcon } from "@/lib/goal-icons"
import type { BudgetCategory, Bucket, Expense } from "@/lib/data"
import { cn } from "@/lib/utils"

type SpendingBucket = Exclude<Bucket, "savings">

const spendingBuckets: SpendingBucket[] = ["needs", "wants"]

const bucketMeta: Record<SpendingBucket, { label: string; description: string; color: string }> = {
  needs: { label: "Needs", description: "Housing, food, transport and bills.", color: "bg-chart-1" },
  wants: { label: "Wants", description: "Optional spending and extras.", color: "bg-chart-2" },
}

const frameworks = [
  { id: "50/30/20" as const, label: "50 / 30 / 20" },
  { id: "zero-based" as const, label: "Zero-based" },
]

export function BudgetPage() {
  const { workspace, updateBudget, setFramework, sweepToSavings, addExpense, removeExpense } = useWorkspace()
  const budget = workspace.budget
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>()
  const [editing, setEditing] = useState<BudgetCategory | undefined>()
  const [defaultBucket, setDefaultBucket] = useState<SpendingBucket>("needs")
  const [incomeDraft, setIncomeDraft] = useState<number | "">(budget.monthlyIncome)
  const [savingsTargetDraft, setSavingsTargetDraft] = useState<number | "">(budget.savingsTarget)
  const [confirmApply, setConfirmApply] = useState(false)

  const monthSaved = useMemo(() => monthToDateSavings(workspace), [workspace])
  const totals = useMemo(
    () => budgetTotals(budget.categories, budget.monthlyIncome, budget.savingsTarget, monthSaved),
    [budget, monthSaved],
  )
  const buckets = useMemo(() => bucketTotals(budget.categories), [budget.categories])
  const savingsRows = useMemo(
    () => savingsByGoal(workspace).filter((row) => row.deposited > 0).slice(0, 4),
    [workspace],
  )
  const recentExpenses = useMemo(
    () =>
      [...workspace.expenses]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 6),
    [workspace.expenses],
  )
  const spentPct = (totals.spent / Math.max(1, budget.monthlyIncome)) * 100
  const savingsPct = (totals.setAside / Math.max(1, budget.savingsTarget)) * 100
  const goalRoom = workspace.goals.reduce(
    (total, goal) => total + Math.max(0, goal.target - goal.saved),
    0,
  )
  const applicable = Math.min(totals.unused, goalRoom, Math.max(0, totals.remaining))
  const alreadyApplied = workspace.lastSweep === new Date().toISOString().slice(0, 7)
  const noPlan = budget.monthlyIncome <= 0
  const hasSavingsTarget = budget.savingsTarget > 0
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
  const daysLeft = Math.max(1, daysInMonth - new Date().getDate() + 1)
  const safeDaily = Math.max(0, totals.remaining / daysLeft)

  const targets: Record<SpendingBucket, number> = {
    needs: budget.monthlyIncome * 0.5,
    wants: budget.monthlyIncome * 0.3,
  }

  function openCreate(bucket: SpendingBucket) {
    setEditing(undefined)
    setDefaultBucket(bucket)
    setDialogOpen(true)
  }

  function openEdit(category: BudgetCategory) {
    setEditing(category)
    if (category.bucket !== "savings") setDefaultBucket(category.bucket)
    setDialogOpen(true)
  }

  function handleFramework(next: "50/30/20" | "zero-based") {
    if (next === budget.framework) return
    setFramework(next)
    toast.success(next === "50/30/20" ? "50/30/20 applied" : "Zero-based applied", {
      description:
        next === "50/30/20"
          ? "Limits were rebalanced to 50% needs, 30% wants, and 20% savings."
          : "Adjust category limits until every franc is allocated.",
    })
  }

  function saveIncome() {
    if (typeof incomeDraft !== "number" || incomeDraft <= 0) return
    updateBudget({ monthlyIncome: incomeDraft })
    toast.success("Income updated", { description: `This month's plan now uses ${formatMoney(incomeDraft)}.` })
  }

  function openExpense(expense?: Expense) {
    setEditingExpense(expense)
    setExpenseOpen(true)
  }

  function deleteExpense(expense: Expense) {
    const category = budget.categories.find((item) => item.id === expense.categoryId)
    removeExpense(expense.id)
    toast.success("Expense removed", {
      description: `${formatMoney(expense.amount)} taken out of ${category?.name ?? "the budget"}.`,
      action: {
        label: "Undo",
        onClick: () =>
          addExpense({
            categoryId: expense.categoryId,
            amount: expense.amount,
            note: expense.note,
          }),
      },
    })
  }

  function saveSavingsTarget() {
    if (typeof savingsTargetDraft !== "number" || savingsTargetDraft <= 0) return
    updateBudget({ savingsTarget: savingsTargetDraft })
    toast.success("Savings target updated", {
      description: `${formatMoney(savingsTargetDraft)} is now set aside each month.`,
    })
  }

  function applyLeftovers() {
    if (applicable <= 0) return
    sweepToSavings(applicable)
    setConfirmApply(false)
    toast.success(`${formatMoney(applicable)} moved to savings`, {
      description: "Added to your goals, starting with the closest to its target.",
    })
  }

  function setMode(mode: "rollover" | "sweep") {
    updateBudget({ rolloverMode: mode })
    toast.success(mode === "rollover" ? "Leftovers will roll over" : "Leftovers will move to savings", {
      description:
        mode === "rollover"
          ? `${formatMoney(totals.unused)} stays in its categories next month.`
          : `${formatMoney(totals.unused)} will be added to savings.`,
    })
  }

  const unallocated = totals.unallocated
  const frameworkCopy =
    budget.framework === "50/30/20"
      ? "50% needs, 30% wants, 20% savings."
      : "Assign every franc to a category."

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={formatDate(new Date(), "long")}
        title="Budget"
        description="Set a limit for each category and track what is left this month."
        actions={
          <>
            <Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 sm:h-9 sm:px-4" onClick={() => openCreate("needs")}>
              <Plus className="size-4" />
              Add category
            </Button>
            <Button className="h-10 gap-1.5 rounded-lg px-3 sm:h-9 sm:px-4" onClick={() => openExpense()}>
              <ReceiptText className="size-4" />
              Add expense
            </Button>
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard
          accent
          label="Monthly income"
          value={formatMoney(budget.monthlyIncome)}
          icon={Wallet}
          hint={`${formatDate(new Date(), "month")} plan`}
        />
        <StatCard
          label="Spent"
          value={formatMoney(totals.spent)}
          icon={ReceiptText}
          hint={
            totals.overspent > 0
              ? `${formatMoney(totals.overspent)} over category limits`
              : `${formatPercent(spentPct)} of income on spending`
          }
        />
        <StatCard
          label="Left to spend"
          value={formatMoney(totals.remaining)}
          icon={CalendarDays}
          hint={`After ${formatMoney(totals.setAside)} set aside · ${formatMoney(safeDaily)} per day`}
        />
      </div>

      <section className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em]">Method</h2>
            <p className="mt-1 text-sm text-muted-foreground">{frameworkCopy}</p>
          </div>
          <div
            className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted/60 p-1 sm:w-auto"
            role="group"
            aria-label="Budget method"
          >
            {frameworks.map((option) => {
              const selected = budget.framework === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleFramework(option.id)}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    selected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/60 pt-3 text-sm text-muted-foreground">
          <span>
            Allocated <span className="num font-medium text-foreground">{formatMoney(totals.allocated)}</span> of{" "}
            <span className="num">{formatMoney(budget.monthlyIncome)}</span>
          </span>
          <span
            className={cn(
              "num font-medium",
              noPlan
                ? "text-muted-foreground"
                : Math.abs(unallocated) < 1000
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-amber-700 dark:text-amber-300",
            )}
          >
            {noPlan
              ? "Set your income to start"
              : Math.abs(unallocated) < 1000
                ? "Balanced"
                : unallocated > 0
                  ? `${formatMoney(unallocated)} unallocated`
                  : `${formatMoney(Math.abs(unallocated))} over income`}
          </span>
          <span className="sm:ml-auto">Limits reset on the 1st</span>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          {spendingBuckets.map((bucket) => {
            const categories = budget.categories.filter((category) => category.bucket === bucket)
            const bucketCap = buckets[bucket].cap
            const bucketSpent = buckets[bucket].spent
            const bucketPct = (bucketSpent / Math.max(1, bucketCap)) * 100
            const target = targets[bucket]
            return (
              <section key={bucket} className="overflow-hidden rounded-2xl border border-border/80 bg-card">
                <div className="flex flex-col gap-2 border-b border-border/60 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-5">
                  <div className="flex items-start gap-2.5">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", bucketMeta[bucket].color)} />
                    <div>
                      <div className="flex items-baseline gap-2">
                        <h2 className="text-[15px] font-semibold tracking-[-0.015em]">{bucketMeta[bucket].label}</h2>
                        <span className="num text-xs text-muted-foreground">{formatPercent(bucketPct)} used</span>
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{bucketMeta[bucket].description}</p>
                    </div>
                  </div>
                  <div className="pl-[18px] sm:pl-0 sm:text-right">
                    <p className="num text-sm font-medium">
                      {formatMoney(bucketSpent)}{" "}
                      <span className="font-normal text-muted-foreground">of {formatMoney(bucketCap)}</span>
                    </p>
                    <p className="num mt-0.5 text-xs text-muted-foreground">
                      {budget.framework === "50/30/20"
                        ? `${formatMoney(target)} target · ${bucket === "needs" ? "50%" : "30%"}`
                        : `${categories.length} categories`}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-border/50">
                  {categories.map((category) => {
                    const pct = (category.spent / Math.max(1, category.cap)) * 100
                    const tone = usageTone(pct)
                    const Icon = categoryIcons[category.icon] ?? Wallet
                    return (
                      <div
                        key={category.id}
                        className="group flex items-start gap-2.5 px-3.5 py-3 transition-colors hover:bg-muted/25 sm:items-center sm:gap-3 sm:px-5"
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border sm:mt-0",
                            tone === "over"
                              ? "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                              : tone === "warn"
                                ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                : "border-border/70 bg-muted/40 text-muted-foreground",
                          )}
                        >
                          <Icon className="size-4" strokeWidth={1.9} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-2">
                            <p className="truncate text-sm font-medium">{category.name}</p>
                            <p className="num text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{formatMoney(category.spent)}</span> of{" "}
                              {formatMoney(category.cap)}
                            </p>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <ProgressBar
                              value={pct}
                              tone={tone}
                              className="h-1.5"
                              label={`${category.name} spending limit`}
                            />
                            <span
                              className={cn(
                                "num w-9 shrink-0 text-right text-xs font-medium",
                                tone === "over"
                                  ? "text-rose-600 dark:text-rose-300"
                                  : tone === "warn"
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-muted-foreground",
                              )}
                            >
                              {Math.round(pct)}%
                            </span>
                          </div>
                          <p
                            className={cn(
                              "mt-1 text-xs",
                              category.spent > category.cap
                                ? "text-rose-600 dark:text-rose-300"
                                : "text-muted-foreground",
                            )}
                          >
                            {category.spent > category.cap
                              ? `${formatMoney(category.spent - category.cap)} over the limit`
                              : category.spent === category.cap
                                ? "Limit reached"
                                : `${formatMoney(category.cap - category.spent)} left this month`}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0 self-start rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:self-center lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                          onClick={() => openEdit(category)}
                          aria-label={`Edit ${category.name}`}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      </div>
                    )
                  })}
                  {categories.length === 0 ? (
                    <p className="px-5 py-5 text-sm text-muted-foreground">No categories yet.</p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => openCreate(bucket)}
                  className="flex w-full items-center gap-1.5 border-t border-border/60 px-[18px] py-3.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-primary sm:px-5"
                >
                  <Plus className="size-3.5" />
                  Add category
                </button>
              </section>
            )
          })}

          <section className="overflow-hidden rounded-2xl border border-border/80 bg-card">
            <div className="flex flex-col gap-2 border-b border-border/60 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-5">
              <div className="flex items-start gap-2.5">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-chart-3" />
                <div>
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em]">Savings</h2>
                    <span className="num text-xs text-muted-foreground">
                      {hasSavingsTarget ? `${formatPercent(savingsPct)} of target` : "No target yet"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Deposits to your goals, counted separately from spending.
                  </p>
                </div>
              </div>
              <div className="pl-[18px] sm:pl-0 sm:text-right">
                <p className="num text-sm font-medium">
                  {formatMoney(totals.setAside)}{" "}
                  <span className="font-normal text-muted-foreground">of {formatMoney(budget.savingsTarget)}</span>
                </p>
                <p className="num mt-0.5 text-xs text-muted-foreground">
                  {!hasSavingsTarget
                    ? "Set a monthly target"
                    : totals.setAside >= budget.savingsTarget
                      ? "Target met this month"
                      : `${formatMoney(budget.savingsTarget - totals.setAside)} to go this month`}
                </p>
              </div>
            </div>

            <div className="px-4 pt-4 sm:px-5">
              <ProgressBar
                value={savingsPct}
                tone={savingsPct >= 100 ? "accent" : "ok"}
                className="h-1.5"
                label="Savings target progress"
              />
            </div>

            <div className="mt-3 divide-y divide-border/50">
              {savingsRows.map(({ goal, deposited }) => {
                const Icon = goalIcon(goal.icon)
                return (
                  <div key={goal.id} className="flex items-center gap-3 px-3.5 py-3 sm:px-5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
                      <Icon className="size-4" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <p className="truncate text-sm font-medium">{goal.name}</p>
                        <p className="num text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">{formatMoney(deposited)}</span> this month
                        </p>
                      </div>
                      <p className="num mt-0.5 text-xs text-muted-foreground">
                        {formatMoney(goal.saved)} of {formatMoney(goal.target)} saved
                      </p>
                    </div>
                  </div>
                )
              })}
              {savingsRows.length === 0 ? (
                <p className="px-4 py-4 text-sm text-muted-foreground sm:px-5">
                  No deposits this month yet.
                </p>
              ) : null}
            </div>

            <Link
              to="/vault"
              className="flex items-center gap-1.5 border-t border-border/60 px-[18px] py-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-primary sm:px-5"
            >
              Manage goals
              <ArrowRight className="size-3.5" />
            </Link>
          </section>
        </div>

        <div className="space-y-4">
          <Panel title="Leftovers" description="Where unused limits go at month end.">
            <div className="space-y-2" role="group" aria-label="Leftover behavior">
              <button
                type="button"
                aria-pressed={budget.rolloverMode === "rollover"}
                onClick={() => setMode("rollover")}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  budget.rolloverMode === "rollover"
                    ? "border-primary/30 bg-primary/[0.04]"
                    : "border-border/70 hover:border-border",
                )}
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <RotateCcw className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium">Roll into next month</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                    Unused limits stay in their categories.
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-pressed={budget.rolloverMode === "sweep"}
                onClick={() => setMode("sweep")}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  budget.rolloverMode === "sweep"
                    ? "border-primary/30 bg-primary/[0.04]"
                    : "border-border/70 hover:border-border",
                )}
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <PiggyBank className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium">Move to savings</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                    Unused limits are added to savings.
                  </span>
                </span>
              </button>
            </div>

            <div className="mt-4 flex items-start justify-between gap-3 border-t border-border/60 pt-3.5">
              <div>
                <Label htmlFor="auto-sweep" className="text-sm font-medium">
                  Remember for month end
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Saved preference for {formatDate(new Date(), "month")}. Use Apply leftovers to
                  run it now.
                </p>
              </div>
              <Switch
                id="auto-sweep"
                checked={budget.sweepUnused}
                onCheckedChange={(checked) => {
                  updateBudget({ sweepUnused: checked })
                  toast.success(checked ? "Leftovers rule saved" : "Leftovers rule off", {
                    description: checked
                      ? "The rule is saved for month end. Apply leftovers runs it now."
                      : "Apply leftovers yourself when you want to move unused limits.",
                  })
                }}
                aria-label="Remember the leftovers rule for month end"
              />
            </div>

            <div className="mt-4 rounded-lg bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <span className="num font-medium text-foreground">{formatMoney(totals.unused)}</span>{" "}
              {!budget.sweepUnused
                ? "is not applied automatically."
                : budget.rolloverMode === "rollover"
                  ? "will roll into next month."
                  : "will move to savings."}
            </div>

            {budget.rolloverMode === "sweep" && !alreadyApplied ? (
              confirmApply ? (
                <div className="mt-3 rounded-lg border border-primary/20 bg-primary/[0.04] p-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Move <span className="num font-medium text-foreground">{formatMoney(applicable)}</span> into
                    your goals now?
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <Button className="h-10 flex-1 rounded-lg" onClick={applyLeftovers} disabled={applicable <= 0}>
                      <Check className="size-4" />
                      Yes, apply
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-10 rounded-lg"
                      onClick={() => setConfirmApply(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="mt-3 h-10 w-full rounded-lg"
                  onClick={() => setConfirmApply(true)}
                  disabled={applicable <= 0}
                >
                  Apply leftovers
                </Button>
              )
            ) : budget.rolloverMode === "sweep" ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Leftovers were applied to savings this month.
              </p>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Leftovers stay in this month&apos;s limits. Next month is not simulated yet.
              </p>
            )}
          </Panel>

          <Panel title="Income" description="Sets the size of this month's plan.">
            <div className="space-y-2">
              <Label htmlFor="monthly-income" className="text-xs">
                Monthly take-home
              </Label>
              <MoneyInput id="monthly-income" value={incomeDraft} onValueChange={setIncomeDraft} />
              <Button
                variant="outline"
                className="h-10 w-full rounded-lg"
                onClick={saveIncome}
                disabled={typeof incomeDraft !== "number" || incomeDraft <= 0 || incomeDraft === budget.monthlyIncome}
              >
                Update income
              </Button>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
              <span>Allocated</span>
              <span className="num">{formatPercent((totals.allocated / Math.max(1, budget.monthlyIncome)) * 100)}</span>
            </div>
            <ProgressBar
              value={(totals.allocated / Math.max(1, budget.monthlyIncome)) * 100}
              tone={totals.allocated > budget.monthlyIncome ? "warn" : "accent"}
              className="mt-2 h-1.5"
              label="Income allocated"
            />
          </Panel>

          <Panel title="Savings target" description="How much of this month's income goes to goals.">
            <div className="space-y-2">
              <Label htmlFor="savings-target" className="text-xs">
                Monthly target
              </Label>
              <MoneyInput
                id="savings-target"
                value={savingsTargetDraft}
                onValueChange={setSavingsTargetDraft}
              />
              <Button
                variant="outline"
                className="h-10 w-full rounded-lg"
                onClick={saveSavingsTarget}
                disabled={
                  typeof savingsTargetDraft !== "number" ||
                  savingsTargetDraft <= 0 ||
                  savingsTargetDraft === budget.savingsTarget
                }
              >
                Update target
              </Button>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
              <span>Set aside</span>
              <span className="num">{formatMoney(totals.setAside)}</span>
            </div>
            <ProgressBar
              value={savingsPct}
              tone={savingsPct >= 100 ? "accent" : "ok"}
              className="mt-2 h-1.5"
              label="Savings target progress"
            />
          </Panel>
        </div>
      </div>

      <Panel
        title="Recent expenses"
        description="Latest entries. Edit or remove a mistake."
        bodyClassName="p-2 sm:p-2.5"
      >
        {recentExpenses.length > 0 ? (
          <div className="divide-y divide-border/50">
            {recentExpenses.map((expense) => {
              const category = budget.categories.find((item) => item.id === expense.categoryId)
              const Icon = categoryIcons[category?.icon ?? ""] ?? Wallet
              return (
                <div key={expense.id} className="flex items-center gap-3 px-1 py-3 sm:px-2">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
                    <Icon className="size-4" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{expense.note || category?.name || "Expense"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {category?.name ?? "Uncategorised"} · {formatDate(expense.date)}
                    </p>
                  </div>
                  <span className="num shrink-0 text-sm font-medium">{formatMoney(expense.amount)}</span>
                  <div className="flex shrink-0 items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:size-9"
                      onClick={() => openExpense(expense)}
                      aria-label={`Edit ${expense.note || "expense"}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 rounded-lg text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 sm:size-9"
                      onClick={() => deleteExpense(expense)}
                      aria-label={`Remove ${expense.note || "expense"}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="px-3 py-8 text-center">
            <p className="text-sm font-medium">No expenses logged</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Add one and it will show up here.
            </p>
          </div>
        )}
      </Panel>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editing}
        defaultBucket={defaultBucket}
      />
      <ExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} expense={editingExpense} />
    </div>
  )
}
