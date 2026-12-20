import { NavLink } from "react-router-dom"
import { ArrowUpRight, Settings2 } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { primaryNav } from "@/components/layout/nav-config"
import { useWorkspace } from "@/store/workspace"
import { budgetTotals } from "@/lib/analytics"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import { ProgressBar } from "@/components/common/progress-bar"
import { MemberAvatar } from "@/components/common/member-avatar"
import { cn } from "@/lib/utils"

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
    isActive
      ? "bg-primary/[0.075] font-semibold text-foreground"
      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
  )
}

export function Sidebar() {
  const { workspace } = useWorkspace()
  const budget = budgetTotals(workspace.budget.categories, workspace.budget.monthlyIncome)
  const spentPct = (budget.spent / Math.max(1, workspace.budget.monthlyIncome)) * 100
  const overBudget = budget.remaining < 0

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[244px] flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="shrink-0 px-4 pb-3 pt-5">
        <Logo />
      </div>

      <nav aria-label="Primary" className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 pt-1">
        <div className="space-y-1">
          {primaryNav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn(
                      "size-[18px] shrink-0",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                    )}
                    strokeWidth={1.8}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="mt-auto pt-6">
          <NavLink
            to="/budget"
            aria-label={`${formatDate(new Date(), "month")} budget: ${
              overBudget ? `${formatMoney(Math.abs(budget.remaining))} over` : `${formatMoney(budget.remaining)} left`
            }`}
            className="group block rounded-xl border border-sidebar-border bg-card/75 p-3.5 transition-colors hover:border-primary/20 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">{formatDate(new Date(), "month")} budget</p>
              <ArrowUpRight className="size-3.5 text-muted-foreground/60 transition-colors group-hover:text-primary" />
            </div>
            <p className="num mt-1.5 text-[17px] font-semibold tracking-[-0.02em]">
              {formatMoney(Math.abs(budget.remaining))}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {overBudget ? "over" : "left"}
              </span>
            </p>
            <ProgressBar
              value={spentPct}
              tone={spentPct >= 100 ? "over" : spentPct >= 78 ? "warn" : "accent"}
              className="mt-2.5 h-1.5"
              label="Monthly budget used"
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{formatPercent(spentPct)} used</span>
              <span className="num">{formatMoney(budget.spent)} spent</span>
            </div>
          </NavLink>
        </div>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <NavLink
          to="/settings"
          aria-label="Open settings"
          className={({ isActive }) =>
            cn(
              "group flex items-center gap-2.5 rounded-xl p-2 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
              isActive ? "bg-primary/[0.075]" : "hover:bg-card/70",
            )
          }
        >
          <MemberAvatar name={workspace.profile.name} tone="violet" size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{workspace.profile.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{workspace.profile.role}</span>
          </span>
          <Settings2 className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
        </NavLink>
      </div>
    </aside>
  )
}
