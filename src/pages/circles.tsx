import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, CalendarDays, KeyRound, Link2, Plus, UsersRound } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { StatCard } from "@/components/common/stat-card"
import { ProgressBar } from "@/components/common/progress-bar"
import { AvatarStack, MemberAvatar } from "@/components/common/member-avatar"
import { CircleMark } from "@/components/common/circle-mark"
import { StatusBadge } from "@/components/common/status-badge"
import { Button } from "@/components/ui/button"
import { CircleDialog } from "@/components/dialogs/circle-dialog"
import { JoinGroupDialog } from "@/components/dialogs/join-group-dialog"
import { useWorkspace } from "@/store/workspace"
import { workspaceTotals } from "@/lib/analytics"
import { formatDate, formatMoney } from "@/lib/format"

const joinButtonClass =
  "h-9 gap-1.5 rounded-lg border-emerald-500/25 bg-emerald-500/[0.045] text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-200"

export function CirclesPage() {
  const { workspace } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const totals = useMemo(() => workspaceTotals(workspace), [workspace])
  const circles = totals.loadedCircles
  const uniqueMembers = new Set(workspace.circles.flatMap((circle) => circle.memberIds)).size
  const upcoming = [...workspace.circles].sort(
    (a, b) => new Date(a.nextPayout.date).getTime() - new Date(b.nextPayout.date).getTime(),
  )

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Group saving"
        title="Circles"
        description="Shared pots with clear contribution rules, member balances, loans and rotating payouts."
        actions={
          <>
            <Button variant="outline" className={joinButtonClass} onClick={() => setJoinOpen(true)}>
              <KeyRound className="size-4" />
              Join a group
            </Button>
            <Button className="h-9 gap-1.5 rounded-lg" onClick={() => setOpen(true)}>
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
          hint={`Across ${circles.length} ${circles.length === 1 ? "circle" : "circles"}`}
        />
        <StatCard
          label="Members saving together"
          value={uniqueMembers}
          icon={UsersRound}
          hint="Some people belong to more than one circle"
        />
        <StatCard
          label="Arrears to recover"
          value={formatMoney(totals.arrears)}
          hint={
            totals.membersLate > 0
              ? `${totals.membersLate} ${totals.membersLate === 1 ? "member needs" : "members need"} a reminder`
              : "Everyone is up to date"
          }
        />
      </div>

      {circles.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border/80 bg-card/50 px-5 py-12 text-center">
          <CircleMark className="mx-auto size-11" />
          <h2 className="mt-3 text-[15px] font-semibold">No circles yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Start a circle with people you trust, or join one someone shared with you. Every payout stays
            on its own ledger — separate from your personal savings.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button className="h-9" onClick={() => setOpen(true)}>
              <Plus className="size-4" />
              Start a circle
            </Button>
            <Button variant="outline" className={joinButtonClass} onClick={() => setJoinOpen(true)}>
              <KeyRound className="size-4" />
              Join with a code
            </Button>
          </div>
        </section>
      ) : (
        <div aria-live="polite" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {circles.map(({ circle, totalContributed, progress, arrears, memberCount, nextPayout, paidMembers }) => {
            const member = workspace.members.find((item) => item.id === nextPayout.memberId)
            return (
              <Link
                key={circle.id}
                to={`/circles/${circle.id}`}
                className={`group flex flex-col rounded-2xl border bg-card p-4 transition-colors hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:p-5 ${
                  circle.sharedGroupId
                    ? "border-emerald-500/25 hover:border-emerald-500/40"
                    : "border-border/80 hover:border-primary/25"
                }`}
              >
                <div className="flex items-start gap-3">
                  <CircleMark color={circle.color} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em]">{circle.name}</h2>
                      <StatusBadge tone={circle.status === "active" ? "accent" : "neutral"}>
                        {circle.status === "active" ? "Active" : "Forming"}
                      </StatusBadge>
                      {circle.sharedGroupId ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          <Link2 className="size-3" />
                          Shared
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {circle.purpose}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border/60 bg-muted/25 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="num text-[17px] font-semibold tracking-[-0.02em]">
                      {formatMoney(totalContributed)}
                    </span>
                    <span className="num text-xs text-muted-foreground">{Math.round(progress)}% of target</span>
                  </div>
                  <ProgressBar
                    value={progress}
                    className="mt-2 h-1.5"
                    label={`${circle.name} contribution progress`}
                  />
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">
                      {formatMoney(circle.contribution)} {circle.cadence}
                    </span>
                    <span>
                      {paidMembers}/{memberCount} fully paid
                    </span>
                  </div>
                </div>

                <p
                  className={
                    arrears > 0
                      ? "mt-2.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                      : "mt-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  }
                >
                  {arrears > 0 ? `${formatMoney(arrears)} in arrears` : "Everyone is up to date"}
                </p>

                <div className="mt-4 flex items-end justify-between gap-3 border-t border-border/60 pt-3">
                  <AvatarStack
                    limit={4}
                    size="xs"
                    people={circle.memberIds.map((id) => {
                      const item = workspace.members.find((candidate) => candidate.id === id)
                      return { name: item?.name ?? "Member", tone: item?.tone }
                    })}
                  />
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Next pot</p>
                    <p className="mt-0.5 text-xs font-medium">
                      {formatDate(nextPayout.date)} · {member?.name.split(" ")[0] ?? "Member"}
                    </p>
                  </div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                  Open circle
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )
          })}

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Plus className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-medium">Start another circle</span>
              <span className="mt-1 block max-w-[200px] text-xs leading-relaxed text-muted-foreground">
                Add people you trust and set the contribution cadence.
              </span>
            </span>
          </button>
        </div>
      )}

      {upcoming.length > 0 ? (
        <Panel
          title="Upcoming payouts"
          description="Who receives the pot next, and when."
          bodyClassName="p-2 sm:p-2.5"
        >
          <div className="divide-y divide-border/60">
            {upcoming.map((circle) => {
              const member = workspace.members.find((item) => item.id === circle.nextPayout.memberId)
              return (
                <div key={circle.id} className="flex flex-wrap items-center gap-3 px-2.5 py-3">
                  <MemberAvatar name={member?.name ?? "Member"} tone={member?.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {member?.name ?? "Member"}{" "}
                      <span className="font-normal text-muted-foreground">
                        receives the {circle.name} pot
                      </span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3" />
                      {formatDate(circle.nextPayout.date, "long")} · {circle.meeting}
                    </p>
                  </div>
                  <span className="num rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                    {formatMoney(circle.nextPayout.amount)}
                  </span>
                  <Button asChild variant="ghost" className="h-8 gap-1 px-2 text-xs">
                    <Link to={`/circles/${circle.id}`}>
                      Details
                      <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                </div>
              )
            })}
          </div>
        </Panel>
      ) : null}

      <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/60 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
        <UsersRound className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          Contributions, arrears and interest come straight from the member ledger. Group money is
          tracked here and never mixed into your personal savings total.
        </p>
      </div>

      <CircleDialog open={open} onOpenChange={setOpen} />
      <JoinGroupDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  )
}
