import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Tone = "positive" | "warning" | "danger" | "neutral" | "accent"

const tones: Record<Tone, { className: string; dot: string }> = {
  positive: {
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  warning: {
    className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  danger: {
    className: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  neutral: {
    className: "border-border bg-muted/50 text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
  accent: {
    className: "border-primary/30 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
}

export function StatusBadge({
  tone = "neutral",
  children,
  dot = true,
  className,
}: {
  tone?: Tone
  children: React.ReactNode
  dot?: boolean
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1 rounded-full px-1.5 py-1", tones[tone].className, className)}
    >
      {dot ? <span className={cn("size-1 rounded-full", tones[tone].dot)} /> : null}
      {children}
    </Badge>
  )
}

export function LoanStatusBadge({ status }: { status: "active" | "partial" | "overdue" | "settled" }) {
  const map = {
    active: { tone: "accent" as const, label: "Active" },
    partial: { tone: "warning" as const, label: "Part paid" },
    overdue: { tone: "danger" as const, label: "Overdue" },
    settled: { tone: "positive" as const, label: "Settled" },
  }
  return <StatusBadge tone={map[status].tone}>{map[status].label}</StatusBadge>
}
