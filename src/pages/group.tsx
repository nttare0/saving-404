import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  Calculator,
  HandCoins,
  KeyRound,
  PiggyBank,
  Plus,
  TriangleAlert,
  UsersRound,
} from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { StatCard } from "@/components/common/stat-card"
import { ProgressBar } from "@/components/common/progress-bar"
import { CircleMark } from "@/components/common/circle-mark"
import { LoanStatusBadge } from "@/components/common/status-badge"
import { AvatarStack, MemberAvatar } from "@/components/common/member-avatar"
import { MoneyInput } from "@/components/common/money-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CircleDialog } from "@/components/dialogs/circle-dialog"
import { JoinGroupDialog } from "@/components/dialogs/join-group-dialog"
import { LoanDialog } from "@/components/dialogs/loan-dialog"
import { RepaymentDialog } from "@/components/dialogs/repayment-dialog"
import { useWorkspace } from "@/store/workspace"
import { loanRows, workspaceTotals, type LoanRow } from "@/lib/analytics"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"

const joinButtonClass =
  "h-9 gap-1.5 rounded-lg border-emerald-500/25 bg-emerald-500/[0.045] text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-200"

type LoanFilter = "all" | "overdue" | "partial" | "active" | "settled"

const loanFilters: { value: LoanFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "partial", label: "Part paid" },
  { value: "active", label: "Active" },
  { value: "settled", label: "Settled" },
]

export function GroupPage() {
  const { workspace } = useWorkspace()
  const [circleOpen, setCircleOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [loanOpen, setLoanOpen] = useState(false)
  const [repaymentLoan, setRepaymentLoan] = useState<LoanRow | null>(null)
  const [repaymentOpen, setRepaymentOpen] = useState(false)
  const [loanFilter, setLoanFilter] = useState<LoanFilter>("all")

  const [calcAmount, setCalcAmount] = useState<number | "">(300_000)
  const [calcRate, setCalcRate] = useState(10)
  const [calcTerm, setCalcTerm] = useState(3)

  const data = useMemo(() => {
    const totals = workspaceTotals(workspace)
    const loans = loanRows(workspace.loans.filter((loan) => Boolean(loan.circleId)))
    const openLoans = loans.filter((loan) => loan.status !== "settled")
    return { totals, loans, openLoans }
  }, [workspace])

  const { totals, loans, openLoans } = data
  const circles = totals.loadedCircles
  const memberCount = new Set(workspace.circles.flatMap((circle) => circle.memberIds)).size
  const visibleCircles = circles.slice(0, 3)
  const filteredLoans =
    loanFilter === "all" ? loans : loans.filter((loan) => loan.status === loanFilter)
  const loanCounts = (status: LoanFilter) =>
    status === "all" ? loans.length : loans.filter((loan) => loan.status === status).length
  const loanTotals = loans.reduce(
    (summary, loan) => {
      summary.principal += loan.principal
      summary.outstanding += loan.outstanding
      return summary
    },
    { principal: 0, outstanding: 0 },
  )
  const dueSoon = [...openLoans]
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    .slice(0, 4)

  const amount = typeof calcAmount === "number" ? calcAmount : 0
  const calcInterest = Math.round(amount * (calcRate / 100) * (calcTerm / 12))
  const calcTotal = amount + calcInterest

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

      <Panel
        title="Loans"
        description="Money lent from a circle, never from personal savings. Interest is calculated upfront."
        action={
          circles.length > 0 ? (
            <Button className="h-8 gap-1 px-2.5 text-xs" onClick={() => setLoanOpen(true)}>
              <Plus className="size-3.5" />
              Record a loan
            </Button>
          ) : null
        }
      >
        {circles.length === 0 ? (
          <div className="rounded-md border border-dashed border-border/80 px-4 py-8 text-center">
            <HandCoins className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">Loans live inside a circle</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
              Start a circle before recording a loan. Group lending is kept separate from your
              personal savings, so your goals are never used to fund it.
            </p>
            <Button asChild variant="outline" className="mt-3 h-9">
              <Link to="/circles">
                <UsersRound className="size-4" />
                Go to circles
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-muted/40 p-1">
                {loanFilters.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLoanFilter(option.value)}
                    aria-pressed={loanFilter === option.value}
                    className={cn(
                      "h-8 shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                      loanFilter === option.value
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                    <span className="ml-1.5 text-muted-foreground">{loanCounts(option.value)}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Interest = principal × rate × term ÷ 12. No compounding, no surprises.
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-border/80 bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="h-10 pl-4 text-xs font-medium text-muted-foreground">
                      Borrower
                    </TableHead>
                    <TableHead className="hidden text-xs font-medium text-muted-foreground sm:table-cell">
                      Terms
                    </TableHead>
                    <TableHead className="text-right text-xs font-medium text-muted-foreground">
                      Outstanding
                    </TableHead>
                    <TableHead className="hidden text-xs font-medium text-muted-foreground lg:table-cell">
                      Repayment
                    </TableHead>
                    <TableHead className="hidden text-xs font-medium text-muted-foreground md:table-cell">
                      Due
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">Status</TableHead>
                    <TableHead className="w-16 pr-4" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLoans.map((loan) => {
                    const circle = workspace.circles.find((item) => item.id === loan.circleId)
                    return (
                      <TableRow key={loan.id} className="border-border/50">
                        <TableCell className="py-2.5 pl-4">
                          <div className="flex items-center gap-2.5">
                            <MemberAvatar
                              name={loan.borrowerName}
                              tone={loan.status === "overdue" ? "rose" : "slate"}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{loan.borrowerName}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {circle?.name ?? "Group loan"} · {loan.purpose}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="num hidden text-xs text-muted-foreground sm:table-cell">
                          {formatMoney(loan.principal)} · {loan.ratePct}% · {loan.termMonths}m
                        </TableCell>
                        <TableCell className="text-right">
                          <p className="num text-sm font-medium">{formatMoney(loan.outstanding)}</p>
                          <p className="num text-xs text-muted-foreground">
                            of {formatMoney(loan.totalDue)}
                          </p>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="w-[120px]">
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>{formatPercent(loan.repaidPct)}</span>
                              <span className="num">{formatMoney(loan.interest)} int.</span>
                            </div>
                            <ProgressBar
                              value={loan.repaidPct}
                              tone={
                                loan.repaidPct >= 100
                                  ? "ok"
                                  : loan.status === "overdue"
                                    ? "over"
                                    : "accent"
                              }
                              className="mt-1 h-1"
                              label={`${loan.borrowerName} repayment progress`}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="num hidden text-xs text-muted-foreground md:table-cell">
                          {formatDate(loan.dueAt)}
                        </TableCell>
                        <TableCell>
                          <LoanStatusBadge status={loan.status} />
                        </TableCell>
                        <TableCell className="pr-3 text-right">
                          {loan.status !== "settled" ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 rounded-lg px-2 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                              onClick={() => {
                                setRepaymentLoan(loan)
                                setRepaymentOpen(true)
                              }}
                            >
                              Repay
                            </Button>
                          ) : circle ? (
                            <Link
                              to={`/circles/${circle.id}`}
                              className="text-xs text-muted-foreground hover:text-foreground"
                            >
                              View
                            </Link>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {filteredLoans.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium">
                    {loans.length === 0 ? "No group loans yet" : "No loans in this view"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {loans.length === 0
                      ? "Record a loan when a member borrows from a circle."
                      : "Try another status, or record a new loan."}
                  </p>
                  {loans.length === 0 ? (
                    <Button className="mt-3 h-9" onClick={() => setLoanOpen(true)}>
                      <Plus className="size-4" />
                      Record a loan
                    </Button>
                  ) : null}
                </div>
              ) : null}
              <p className="border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
                {filteredLoans.length} of {loans.length} loans ·{" "}
                {formatMoney(loanTotals.principal)} principal · totals update as repayments are
                recorded.
              </p>
            </div>
          </div>
        )}
      </Panel>

      {circles.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Panel
            title="Interest calculator"
            description="Model a group loan before you commit to the terms."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="calc-amount">Principal</Label>
                <MoneyInput id="calc-amount" value={calcAmount} onValueChange={setCalcAmount} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-rate">Rate (per year)</Label>
                <div className="relative">
                  <Input
                    id="calc-rate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={calcRate}
                    onChange={(event) => setCalcRate(Number(event.target.value))}
                    className="num h-10 pr-8"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-term">Term</Label>
                <Select value={String(calcTerm)} onValueChange={(value) => setCalcTerm(Number(value))}>
                  <SelectTrigger id="calc-term" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 6, 12].map((months) => (
                      <SelectItem
                        key={months}
                        value={String(months)}
                        textValue={`${months} ${months === 1 ? "month" : "months"}`}
                      >
                        {months} {months === 1 ? "month" : "months"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 grid gap-px overflow-hidden rounded-md border border-border/70 bg-border/60 sm:grid-cols-3">
              <div className="bg-card p-3">
                <p className="text-xs text-muted-foreground">Interest</p>
                <p className="num mt-1 text-[15px] font-semibold">{formatMoney(calcInterest)}</p>
              </div>
              <div className="bg-card p-3">
                <p className="text-xs text-muted-foreground">Total back</p>
                <p className="num mt-1 text-[15px] font-semibold">{formatMoney(calcTotal)}</p>
              </div>
              <div className="bg-card p-3">
                <p className="text-xs text-muted-foreground">Per month</p>
                <p className="num mt-1 text-[15px] font-semibold">
                  {formatMoney(calcTotal / Math.max(1, calcTerm))}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-3 h-9 gap-1.5 rounded-lg"
              onClick={() => setLoanOpen(true)}
            >
              <Plus className="size-4" /> Record a loan with these terms
            </Button>
          </Panel>

          <Panel
            title="Due soon"
            description="The next repayments to watch."
            bodyClassName="p-2 sm:p-2.5"
          >
            <div className="divide-y divide-border/60">
              {dueSoon.map((loan) => (
                <div key={loan.id} className="flex items-center gap-3 px-2.5 py-2.5">
                  <MemberAvatar
                    name={loan.borrowerName}
                    tone={loan.status === "overdue" ? "rose" : "slate"}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{loan.borrowerName}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {formatDate(loan.dueAt, "long")} · {formatMoney(loan.outstanding)} left
                    </p>
                  </div>
                  <LoanStatusBadge status={loan.status} />
                </div>
              ))}
              {dueSoon.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No open loans right now.
                </p>
              ) : null}
            </div>
            <div className="mt-2 border-t border-border/60 px-2.5 pt-3 text-xs leading-relaxed text-muted-foreground">
              Repayments are recorded against principal plus interest. Overdue loans stay visible
              until fully settled.
            </div>
          </Panel>
        </div>
      ) : null}

      <CircleDialog open={circleOpen} onOpenChange={setCircleOpen} />
      <JoinGroupDialog open={joinOpen} onOpenChange={setJoinOpen} />
      <LoanDialog open={loanOpen} onOpenChange={setLoanOpen} />
      <RepaymentDialog loan={repaymentLoan} open={repaymentOpen} onOpenChange={setRepaymentOpen} />
    </div>
  )
}
