import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  deltaTone = "positive",
  accent = false,
  className,
}: {
  label: string
  value: React.ReactNode
  icon?: LucideIcon
  hint?: React.ReactNode
  delta?: string
  deltaTone?: "positive" | "negative" | "neutral"
  accent?: boolean
  className?: string
}) {
  const deltaIsNumeric = Boolean(delta && /^[+\-−\d]/.test(delta))
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-lg border border-border bg-card p-4 text-card-foreground",
        accent && "border-primary/30 bg-primary/[0.035]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[10px] font-medium uppercase leading-4 tracking-[0.08em] text-muted-foreground">
          {label}
        </p>
        {Icon ? (
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-md border border-border bg-background text-muted-foreground",
              accent && "border-primary/25 bg-primary/10 text-primary",
            )}
          >
            <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
        <p className="num text-[24px] font-medium leading-none tracking-[-0.03em] text-foreground">
          {value}
        </p>
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em]",
              deltaTone === "positive" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
              deltaTone === "negative" && "bg-rose-500/10 text-rose-700 dark:text-rose-300",
              deltaTone === "neutral" && "bg-muted text-muted-foreground",
            )}
          >
            {deltaIsNumeric && deltaTone !== "neutral" ? (
              deltaTone === "negative" ? (
                <ArrowDownRight className="size-3" />
              ) : (
                <ArrowUpRight className="size-3" />
              )
            ) : null}
            {delta}
          </span>
        ) : null}
      </div>
      {hint ? <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{hint}</div> : null}
    </div>
  )
}
