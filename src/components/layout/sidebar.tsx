import { NavLink, useLocation } from "react-router-dom"
import { ArrowUpRight, Settings2, Users } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { groupNav, personalNav } from "@/components/layout/nav-config"
import { GROUP_SAVING_ENABLED } from "@/lib/features"
import { useWorkspace } from "@/store/workspace"
import { useAuth } from "@/components/auth/auth-provider"
import { budgetTotals, monthToDateSavings, workspaceTotals } from "@/lib/analytics"
import { goalIcon } from "@/lib/goal-icons"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import { ProgressBar } from "@/components/common/progress-bar"
import { ProfileAvatar, profileAvatarSeed } from "@/components/common/profile-avatar"
import { cn } from "@/lib/utils"

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
    isActive
      ? "bg-accent font-medium text-foreground"
      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
  )
}

export function Sidebar() {
  const { workspace } = useWorkspace()
  const { user } = useAuth()
  const location = useLocation()
  const isGroupRoute = ["/group", "/circles", "/loans"].some(
    (path) => location.pathname === path || location.pathname.startsWith(`${path}/`),
  )
  const groupTotals = workspaceTotals(workspace)
  const budget = budgetTotals(
    workspace.budget.categories,
    workspace.budget.monthlyIncome,
    workspace.budget.savingsTarget,
    monthToDateSavings(workspace),
  )
  const usedPct = (budget.committed / Math.max(1, workspace.budget.monthlyIncome)) * 100
  const overBudget = budget.remaining < 0
  const nextGoal = workspace.goals
    .filter((goal) => goal.saved < goal.target)
    .sort((a, b) => b.saved / Math.max(1, b.target) - a.saved / Math.max(1, a.target))[0]
  const NextGoalIcon = goalIcon(nextGoal?.icon)

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[244px] flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="shrink-0 px-4 pb-3 pt-5">
        <Logo />
      </div>

      <nav aria-label="Primary" className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 pt-1">
        <div className="space-y-1">
          <p className="px-3 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Personal</p>
          {personalNav.map((item) => (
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

        {GROUP_SAVING_ENABLED ? (
          <div className="mt-5 space-y-1">
            <p className="px-3 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Group</p>
            {groupNav.map((item) => (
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
        ) : null}

        {!isGroupRoute && nextGoal ? (
          <div className="mt-5 border-t border-sidebar-border/70 px-2 pt-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Next goal</p>
            <NavLink
              to="/vault"
              className="group mt-2 flex items-center gap-2.5 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/[0.07] text-primary">
                <NextGoalIcon className="size-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{nextGoal.name}</span>
                <span className="num block text-xs text-muted-foreground">
                  {Math.round((nextGoal.saved / Math.max(1, nextGoal.target)) * 100)}% ·{" "}
                  {formatMoney(nextGoal.target - nextGoal.saved)} to go
                </span>
              </span>
            </NavLink>
            <ProgressBar
              value={(nextGoal.saved / Math.max(1, nextGoal.target)) * 100}
              className="mt-2 h-1"
              label={`${nextGoal.name} progress`}
            />
          </div>
        ) : null}

        <div className="mt-auto pt-6">
          {isGroupRoute ? (
            <NavLink
              to="/group"
              aria-label={`Group saving: ${formatMoney(groupTotals.circleTotal)} saved across ${groupTotals.loadedCircles.length} circles`}
              className="group block rounded-md border border-sidebar-border bg-card/75 p-3.5 transition-colors hover:border-primary/30 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Group saving</p>
                <ArrowUpRight className="size-3.5 text-muted-foreground/60 transition-colors group-hover:text-primary" />
              </div>
              <p className="num mt-1.5 text-[17px] font-semibold tracking-[-0.02em]">
                {formatMoney(groupTotals.circleTotal)}
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-3.5" />
                <span>
                  {groupTotals.loadedCircles.length}{" "}
                  {groupTotals.loadedCircles.length === 1 ? "circle" : "circles"} ·{" "}
                  {groupTotals.membersLate} behind
                </span>
              </div>
            </NavLink>
          ) : (
          <NavLink
            to="/budget"
            aria-label={`${formatDate(new Date(), "month")} budget: ${
              overBudget ? `${formatMoney(Math.abs(budget.remaining))} over` : `${formatMoney(budget.remaining)} left`
            }`}
            className="group block rounded-md border border-sidebar-border bg-card/75 p-3.5 transition-colors hover:border-primary/30 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{formatDate(new Date(), "month")} budget</p>
              <ArrowUpRight className="size-3.5 text-muted-foreground/60 transition-colors group-hover:text-primary" />
            </div>
            <p className="num mt-1.5 text-[17px] font-semibold tracking-[-0.02em]">
              {formatMoney(Math.abs(budget.remaining))}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {overBudget ? "over" : "left"}
              </span>
            </p>
            <ProgressBar
              value={usedPct}
              tone={usedPct >= 100 ? "over" : usedPct >= 78 ? "warn" : "accent"}
              className="mt-2.5 h-1.5"
              label="Monthly income committed"
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{formatPercent(usedPct)} committed</span>
              <span className="num">{formatMoney(budget.setAside)} saved</span>
            </div>
          </NavLink>
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <NavLink
          to="/settings"
          aria-label="Open settings"
          title="Settings"
          className={({ isActive }) =>
            cn(
              "group flex items-center gap-2.5 rounded-md p-2 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
              isActive ? "bg-accent" : "hover:bg-accent/60",
            )
          }
        >
          <ProfileAvatar
            seed={profileAvatarSeed(user?.id, workspace.profile.email, workspace.profile.name)}
            name={workspace.profile.name}
            size="md"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {workspace.profile.name || "Your profile"}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {workspace.profile.name ? workspace.profile.role : "Add your name and details"}
            </span>
          </span>
          <Settings2
            className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground"
            aria-hidden="true"
          />
          <span className="sr-only">Settings</span>
        </NavLink>
      </div>
    </aside>
  )
}
