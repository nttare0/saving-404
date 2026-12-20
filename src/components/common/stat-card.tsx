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
        "group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 sm:p-5",
        accent && "border-primary/20 bg-primary/[0.035]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-lg border border-border/70 bg-background/70 text-muted-foreground sm:size-8",
              accent && "border-primary/15 bg-primary/10 text-primary",
            )}
          >
            <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
        <p className="num text-[22px] font-semibold leading-none tracking-[-0.04em] text-foreground lg:text-[24px] xl:text-[26px]">
          {value}
        </p>
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium sm:text-xs",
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
      {hint ? <div className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{hint}</div> : null}
    </div>
  )
}
