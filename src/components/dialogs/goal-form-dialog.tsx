import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Check, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MoneyInput } from "@/components/common/money-input"
import { useWorkspace } from "@/store/workspace"
import { formatDate, formatMoney } from "@/lib/format"
import { goalIconChoices } from "@/lib/goal-icons"
import type { Goal } from "@/lib/data"
import { cn } from "@/lib/utils"

function dateInputValue(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-CA")
}

function defaultDeadline() {
  const date = new Date()
  date.setMonth(date.getMonth() + 6)
  return date.toLocaleDateString("en-CA")
}

export function GoalFormDialog({
  open,
  onOpenChange,
  goal,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal?: Goal
}) {
  const { workspace, addGoal, updateGoal, removeGoal, withdrawFromGoal } = useWorkspace()
  const [name, setName] = useState("")
  const [target, setTarget] = useState<number | "">("")
  const [deadline, setDeadline] = useState(defaultDeadline())
  const [icon, setIcon] = useState("shield")
  const [withdrawAmount, setWithdrawAmount] = useState<number | "">("")

  const editing = Boolean(goal)
  const liveGoal = goal ? workspace.goals.find((item) => item.id === goal.id) : undefined
  const saved = liveGoal?.saved ?? 0
  const trimmed = name.trim()
  const targetValue = typeof target === "number" ? target : 0
  const targetTooLow = editing && targetValue > 0 && targetValue <= saved
  const canSave = trimmed.length > 0 && targetValue > 0 && !targetTooLow && Boolean(deadline)

  useEffect(() => {
    if (!open) return
    setName(goal?.name ?? "")
    setTarget(goal?.target ?? "")
    setDeadline(goal ? dateInputValue(goal.deadline) : defaultDeadline())
    setIcon(goal?.icon ?? "shield")
    setWithdrawAmount("")
  }, [open, goal])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!canSave) return
    const payload = {
      name: trimmed,
      target: targetValue,
      deadline: new Date(`${deadline}T12:00:00`).toISOString(),
      icon,
    }
    if (goal) {
      updateGoal(goal.id, payload)
      toast.success("Goal updated", { description: `${trimmed} now targets ${formatMoney(targetValue)}.` })
    } else {
      addGoal(payload)
      toast.success("Goal created", { description: `Start saving toward ${trimmed}.` })
    }
    onOpenChange(false)
  }

  function handleWithdraw() {
    if (!goal || typeof withdrawAmount !== "number" || withdrawAmount <= 0) return
    const amount = Math.min(withdrawAmount, saved)
    if (amount <= 0) return
    withdrawFromGoal(goal.id, amount)
    setWithdrawAmount("")
    toast.success(`${formatMoney(amount)} withdrawn`, {
      description: `Moved out of ${goal.name}. It stays in your activity log.`,
    })
  }

  function handleDelete() {
    if (!goal || saved > 0) return
    removeGoal(goal.id)
    toast.success("Goal deleted", { description: `${goal.name} was removed.` })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] overflow-hidden rounded-2xl border-border/80 p-0 max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-3xl sm:max-w-[460px]">
        <form onSubmit={submit} className="flex max-h-[94dvh] flex-col">
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/20 sm:hidden" />

          <DialogHeader className="shrink-0 px-5 py-4 text-left">
            <DialogTitle className="text-[18px] leading-snug tracking-[-0.02em]">
              {editing ? "Edit goal" : "New goal"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Change the name, target, deadline, or icon."
                : "Name what you are saving for and set a target."}
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="goal-name" className="text-xs">
                Goal name
              </Label>
              <Input
                id="goal-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Emergency fund"
                maxLength={40}
                className="h-10 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-target" className="text-xs">
                Target amount
              </Label>
              <MoneyInput id="goal-target" value={target} onValueChange={setTarget} />
              {targetTooLow ? (
                <p className="text-xs text-rose-600 dark:text-rose-300">
                  Target must be above the {formatMoney(saved)} already saved.
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-deadline" className="text-xs">
                Target date
              </Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                className="h-10 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-muted-foreground">Icon</span>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Goal icon">
                {goalIconChoices.map((choice) => {
                  const Icon = choice.icon
                  const selected = choice.id === icon
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setIcon(choice.id)}
                      className={cn(
                        "flex h-11 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        selected
                          ? "border-primary/30 bg-primary/[0.06] text-primary"
                          : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.9} />
                      <span className="sr-only">{choice.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {editing && goal ? (
              <div className="space-y-3 border-t border-border/60 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">Withdraw</span>
                  <span className="num text-xs text-muted-foreground">{formatMoney(saved)} available</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Moves money out of this goal. It stays in your activity log.
                </p>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <MoneyInput
                      aria-label="Amount to withdraw"
                      value={withdrawAmount}
                      onValueChange={setWithdrawAmount}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 shrink-0 rounded-lg px-3"
                    onClick={handleWithdraw}
                    disabled={
                      saved <= 0 ||
                      typeof withdrawAmount !== "number" ||
                      withdrawAmount <= 0 ||
                      withdrawAmount > saved
                    }
                  >
                    Withdraw
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Target date {formatDate(liveGoal?.deadline ?? goal.deadline)} · {formatMoney(saved)} saved
                </p>
              </div>
            ) : null}
          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              {editing ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 justify-start px-3 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 sm:h-10 dark:text-rose-300"
                  onClick={handleDelete}
                  disabled={saved > 0}
                  title={saved > 0 ? "Withdraw the full balance before deleting" : undefined}
                >
                  <Trash2 className="size-4" />
                  Delete goal
                </Button>
              ) : (
                <span className="hidden sm:block" />
              )}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onOpenChange(false)}
                  className="h-11 w-full sm:h-10 sm:w-auto"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!canSave} className="h-11 w-full sm:h-10 sm:w-auto">
                  <Check className="size-4" />
                  {editing ? "Save changes" : "Create goal"}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
