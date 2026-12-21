import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, HandCoins, KeyRound, PiggyBank, Plus, UsersRound } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { StatCard } from "@/components/common/stat-card"
import { ProgressBar } from "@/components/common/progress-bar"
import { CircleMark } from "@/components/common/circle-mark"
import { LoanStatusBadge } from "@/components/common/status-badge"
import { AvatarStack } from "@/components/common/member-avatar"
import { Button } from "@/components/ui/button"
import { CircleDialog } from "@/components/dialogs/circle-dialog"
import { JoinGroupDialog } from "@/components/dialogs/join-group-dialog"
import { useWorkspace } from "@/store/workspace"
import { loanRows, workspaceTotals } from "@/lib/analytics"
import { formatDate, formatMoney } from "@/lib/format"

const joinButtonClass =
  "h-9 gap-1.5 rounded-lg border-emerald-500/25 bg-emerald-500/[0.045] text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-200"

export function GroupPage() {
  const { workspace } = useWorkspace()
  const [circleOpen, setCircleOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)

  const data = useMemo(() => {
    const totals = workspaceTotals(workspace)
    const loans = loanRows(workspace.loans.filter((loan) => Boolean(loan.circleId)))
    const openLoans = loans.filter((loan) => loan.status !== "settled")
    return { totals, openLoans }
  }, [workspace])

  const { totals, openLoans } = data
  const circles = totals.loadedCircles
  const memberCount = new Set(workspace.circles.flatMap((circle) => circle.memberIds)).size
  const visibleCircles = circles.slice(0, 3)
  const visibleLoans = openLoans.slice(0, 3)

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Group saving"
        title="Group saving"
        description="Circles, contributions, payouts and group loans. Kept separate from your personal goals and budget."
        actions={
          <>
            <Button variant="outline" className={joinButtonClass} onClick={() => setJoinOpen(true)}>
              <KeyRound className="size-4" />
              Join a group
            </Button>
            <Button className="h-9 gap-1.5 rounded-lg" onClick={() => setCircleOpen(true)}>
              <Plus className="size-4" />
              New circle
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Saved in circles"
          value={formatMoney(totals.circleTotal)}
          icon={UsersRound}
          accent
          hint={`${circles.length} ${circles.length === 1 ? "circle" : "circles"} · ${memberCount} ${memberCount === 1 ? "member" : "members"}`}
        />
        <StatCard
          label="Outstanding loans"
          value={formatMoney(totals.lending)}
          icon={HandCoins}
          hint={`${openLoans.length} open · ${formatMoney(totals.expectedInterest)} expected interest`}
        />
        <StatCard
          label="Arrears"
          value={formatMoney(totals.arrears)}
          icon={PiggyBank}
          hint={
            totals.membersLate > 0
              ? `${totals.membersLate} ${totals.membersLate === 1 ? "member needs" : "members need"} a reminder`
              : "Everyone is up to date"
          }
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Panel
          title="Your circles"
          description="Each circle keeps its own ledger and payout order. Create as many as you need."
          action={
            circles.length > 0 ? (
              <Button asChild variant="ghost" className="h-8 gap-1 px-2 text-xs">
                <Link to="/circles">
                  View all
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            ) : null
          }
        >
          {circles.length === 0 ? (
            <div className="rounded-md border border-dashed border-border/80 px-4 py-8 text-center">
              <CircleMark className="mx-auto" />
              <p className="mt-3 text-sm font-medium">No circles yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Start a circle with people you trust, set the contribution, and track every payout here.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button className="h-9" onClick={() => setCircleOpen(true)}>
                  <Plus className="size-4" />
                  Start a circle
                </Button>
                <Button variant="outline" className={joinButtonClass} onClick={() => setJoinOpen(true)}>
                  <KeyRound className="size-4" />
                  Join with a code
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleCircles.map((circle) => {
                const people = workspace.members.filter((member) =>
                  circle.circle.memberIds.includes(member.id),
                )
                return (
                  <Link
                    key={circle.circle.id}
                    to={`/circles/${circle.circle.id}`}
                    className="block rounded-md border border-border/70 p-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <div className="flex items-start gap-3">
                      <CircleMark color={circle.circle.color} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-medium">{circle.circle.name}</p>
                          <p className="num shrink-0 text-sm font-semibold">
                            {formatMoney(circle.totalContributed)}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {formatMoney(circle.circle.contribution)} · {circle.circle.cadence}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <AvatarStack people={people} limit={3} size="xs" />
                          <span className="text-xs text-muted-foreground">
                            {circle.paidMembers}/{circle.memberCount} paid
                          </span>
                        </div>
                        <ProgressBar
                          value={circle.progress}
                          className="mt-2 h-1"
                          label={`${circle.circle.name} contribution progress`}
                        />
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel
            title="Group loans"
            description="Money lent from a circle, never from personal savings."
            action={
              openLoans.length > 0 ? (
                <Button asChild variant="ghost" className="h-8 gap-1 px-2 text-xs">
                  <Link to="/loans">
                    View all
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              ) : null
            }
          >
            {openLoans.length === 0 ? (
              <div className="rounded-md border border-dashed border-border/80 px-4 py-6 text-center">
                <HandCoins className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">No group loans</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {circles.length > 0
                    ? "Record a loan when a member borrows from a circle."
                    : "Start a circle before recording a loan."}
                </p>
                <Button asChild variant="outline" className="mt-3 h-9">
                  <Link to={circles.length > 0 ? "/loans" : "/circles"}>
                    {circles.length > 0 ? "Record a loan" : "Go to circles"}
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {visibleLoans.map((loan) => (
                  <div key={loan.id} className="rounded-md border border-border/70 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{loan.borrowerName}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {loan.purpose} · due {formatDate(loan.dueAt, "short")}
                        </p>
                      </div>
                      <p className="num shrink-0 text-sm font-semibold">
                        {formatMoney(loan.outstanding)}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <LoanStatusBadge status={loan.status} />
                      <span className="text-xs text-muted-foreground">
                        {formatMoney(loan.repaid)} of {formatMoney(loan.totalDue)} back
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="How the two sides work">
            <div className="space-y-2">
              <Link
                to="/vault"
                className="flex items-start gap-3 rounded-md border border-border/70 p-3 transition-colors hover:bg-muted/40"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <PiggyBank className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Personal saving</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Your goals, deposits and monthly budget. Nothing here is shared.
                  </span>
                </span>
              </Link>
              <div className="flex items-start gap-3 rounded-md border border-border/70 p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <UsersRound className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Group saving</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Circles, member contributions, payouts and group loans.
                  </span>
                </span>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <CircleDialog open={circleOpen} onOpenChange={setCircleOpen} />
      <JoinGroupDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  )
}
