import { useMemo, useState } from "react"
import { toast } from "sonner"
import { CalendarDays, Pencil, PiggyBank, Plus, ReceiptText, RotateCcw, Wallet } from "lucide-react"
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
import { budgetTotals, bucketTotals, usageTone } from "@/lib/analytics"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import { categoryIcons } from "@/lib/category-icons"
import type { BudgetCategory, Bucket } from "@/lib/data"
import { cn } from "@/lib/utils"

const bucketMeta: Record<Bucket, { label: string; description: string; color: string }> = {
  needs: { label: "Needs", description: "Housing, food, transport and bills.", color: "bg-chart-1" },
  wants: { label: "Wants", description: "Optional spending and extras.", color: "bg-chart-2" },
  savings: { label: "Savings", description: "Money set aside for later.", color: "bg-chart-3" },
}

const frameworks = [
  { id: "50/30/20" as const, label: "50 / 30 / 20" },
  { id: "zero-based" as const, label: "Zero-based" },
]

export function BudgetPage() {
  const { workspace, updateBudget, setFramework } = useWorkspace()
  const budget = workspace.budget
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetCategory | undefined>()
  const [defaultBucket, setDefaultBucket] = useState<Bucket>("needs")
  const [incomeDraft, setIncomeDraft] = useState<number | "">(budget.monthlyIncome)

  const totals = useMemo(() => budgetTotals(budget.categories, budget.monthlyIncome), [budget])
  const buckets = useMemo(() => bucketTotals(budget.categories), [budget.categories])
  const spentPct = (totals.spent / Math.max(1, budget.monthlyIncome)) * 100
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
  const daysLeft = Math.max(1, daysInMonth - new Date().getDate() + 1)
  const safeDaily = Math.max(0, totals.remaining / daysLeft)

  const targets: Record<Bucket, number> = {
    needs: budget.monthlyIncome * 0.5,
    wants: budget.monthlyIncome * 0.3,
    savings: budget.monthlyIncome * 0.2,
  }

  function openCreate(bucket: Bucket) {
    setEditing(undefined)
    setDefaultBucket(bucket)
    setDialogOpen(true)
  }

  function openEdit(category: BudgetCategory) {
    setEditing(category)
    setDefaultBucket(category.bucket)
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
            <Button className="h-10 gap-1.5 rounded-lg px-3 sm:h-9 sm:px-4" onClick={() => setExpenseOpen(true)}>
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
              : `${formatPercent(spentPct)} of income`
          }
        />
        <StatCard
          label="Left to spend"
          value={formatMoney(totals.remaining)}
          icon={CalendarDays}
          hint={`About ${formatMoney(safeDaily)} per day for ${daysLeft} days`}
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
              Math.abs(unallocated) < 1000 ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300",
            )}
          >
            {Math.abs(unallocated) < 1000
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
          {(["needs", "wants", "savings"] as Bucket[]).map((bucket) => {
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
                        ? `${formatMoney(target)} target · ${bucket === "needs" ? "50%" : bucket === "wants" ? "30%" : "20%"}`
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
                  Apply automatically
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  At the end of {formatDate(new Date(), "month")}.
                </p>
              </div>
              <Switch
                id="auto-sweep"
                checked={budget.sweepUnused}
                onCheckedChange={(checked) => {
                  updateBudget({ sweepUnused: checked })
                  toast.success(
                    checked ? "Automatic leftovers on" : "Automatic leftovers off",
                    {
                      description: checked
                        ? "Unused limits follow this rule at month end."
                        : "Apply leftovers yourself when the month closes.",
                    },
                  )
                }}
                aria-label="Automatically apply leftovers"
              />
            </div>

            <div className="mt-4 rounded-lg bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <span className="num font-medium text-foreground">{formatMoney(totals.unused)}</span>{" "}
              {!budget.sweepUnused
                ? "is not applied automatically. Apply it when the month closes."
                : budget.rolloverMode === "rollover"
                  ? "will roll into next month."
                  : "will move to savings."}
            </div>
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
        </div>
      </div>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editing}
        defaultBucket={defaultBucket}
      />
      <ExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} />
    </div>
  )
}
