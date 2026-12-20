import { useMemo, useState } from "react"
import { toast } from "sonner"
import { CalendarClock, Laptop, Plane, Plus, Shield, Target, Wallet, type LucideIcon } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { ProgressBar } from "@/components/common/progress-bar"
import { MoneyInput } from "@/components/common/money-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { SavingsAreaChart } from "@/components/charts/savings-area"
import { GoalDialog } from "@/components/dialogs/goal-dialog"
import { useWorkspace } from "@/store/workspace"
import { monthToDateSavings, personalTrend } from "@/lib/analytics"
import { daysBetween, formatDate, formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"

const iconMap: Record<string, LucideIcon> = {
  shield: Shield,
  laptop: Laptop,
  plane: Plane,
  wallet: Wallet,
}

export function VaultPage() {
  const { workspace, updateVault } = useWorkspace()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [goalId, setGoalId] = useState<string | undefined>()
  const [monthlyDraft, setMonthlyDraft] = useState<number | "">(workspace.vault.monthlyAmount)

  const personal = workspace.goals.reduce((sum, goal) => sum + goal.saved, 0)
  const targetTotal = workspace.goals.reduce((sum, goal) => sum + goal.target, 0)
  const remaining = Math.max(0, targetTotal - personal)
  const overall = (personal / Math.max(1, targetTotal)) * 100
  const completed = workspace.goals.filter((goal) => goal.saved >= goal.target).length
  const thisMonth = monthToDateSavings(workspace)
  const trend = useMemo(() => personalTrend(personal, thisMonth), [personal, thisMonth])
  const monthly = workspace.vault.autoSave ? workspace.vault.monthlyAmount : 0
  const monthsToFinish = monthly > 0 ? Math.ceil(remaining / monthly) : 0
  const projection = new Date()
  projection.setMonth(projection.getMonth() + monthsToFinish)

  function openGoal(id?: string) {
    setGoalId(id)
    setDialogOpen(true)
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
          <Button className="h-10 gap-1.5 rounded-lg sm:h-9" onClick={() => openGoal()}>
            <Plus className="size-4" />
            Save money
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
              of {formatMoney(targetTotal)} across {workspace.goals.length} goals · {completed} funded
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
              const Icon = iconMap[goal.icon] ?? Target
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
              )
            })}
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

      <GoalDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultGoalId={goalId} />
    </div>
  )
}
