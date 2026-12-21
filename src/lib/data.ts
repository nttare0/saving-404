export type Cadence = "weekly" | "monthly"
export type Bucket = "needs" | "wants" | "savings"
export type Framework = "50/30/20" | "zero-based"
export type RolloverMode = "rollover" | "sweep"
export type LoanStatus = "active" | "partial" | "overdue" | "settled"

export const memberTones = ["blue", "teal", "cyan", "amber", "rose", "slate", "emerald"] as const
export type MemberTone = (typeof memberTones)[number]

export type Member = {
  id: string
  name: string
  phone: string
  tone: MemberTone
}

export type Cycle = {
  key: string
  label: string
  date: string
}

export type Circle = {
  id: string
  name: string
  purpose: string
  cadence: Cadence
  contribution: number
  memberIds: string[]
  adminId: string
  color: string
  startedAt: string
  cycles: Cycle[]
  nextPayout: { memberId: string; date: string; amount: number }
  meeting: string
  status: "active" | "forming"
  sharedGroupId?: string
  sharedJoinCode?: string
  sharedMemberCount?: number
}

export type Contribution = {
  id: string
  circleId: string
  memberId: string
  amount: number
  date: string
  cycleKey: string
  method: "Mobile money" | "Bank transfer" | "Cash"
}

export type Payout = {
  id: string
  circleId: string
  memberId: string
  amount: number
  date: string
}

export type Loan = {
  id: string
  borrowerName: string
  memberId?: string
  circleId?: string
  principal: number
  ratePct: number
  termMonths: number
  issuedAt: string
  dueAt: string
  repaid: number
  purpose: string
}

export type BudgetCategory = {
  id: string
  name: string
  bucket: Bucket
  cap: number
  spent: number
  icon: string
  rolloverFrom?: number
}

export type Goal = {
  id: string
  name: string
  target: number
  saved: number
  deadline: string
  icon: string
}

export type BudgetState = {
  monthlyIncome: number
  savingsTarget: number
  framework: Framework
  rolloverMode: RolloverMode
  sweepUnused: boolean
  categories: BudgetCategory[]
}

export type VaultSettings = {
  autoSave: boolean
  monthlyAmount: number
  roundUp: boolean
}

export type VaultEntry = {
  id: string
  goalId: string
  amount: number
  date: string
  source: "top-up" | "auto-save" | "round-up" | "withdrawal"
}

export type Expense = {
  id: string
  categoryId: string
  amount: number
  note: string
  date: string
}

export type Workspace = {
  profile: {
    name: string
    firstName: string
    email: string
    phone: string
    role: string
  }
  members: Member[]
  circles: Circle[]
  contributions: Contribution[]
  payouts: Payout[]
  loans: Loan[]
  budget: BudgetState
  goals: Goal[]
  vault: VaultSettings
  vaultLog: VaultEntry[]
  expenses: Expense[]
  lastSweep?: string
}

export const TODAY = new Date()

/**
 * A new, empty workspace. Saving 404 does not ship sample goals, deposits,
 * expenses, or budget figures; every number in the app comes from the user.
 */
export const emptyWorkspace: Workspace = {
  profile: {
    name: "",
    firstName: "",
    email: "",
    phone: "",
    role: "Personal saver",
  },
  members: [],
  circles: [],
  contributions: [],
  payouts: [],
  loans: [],
  budget: {
    monthlyIncome: 0,
    savingsTarget: 0,
    framework: "50/30/20",
    rolloverMode: "rollover",
    sweepUnused: false,
    categories: [],
  },
  goals: [],
  vault: {
    autoSave: false,
    monthlyAmount: 0,
    roundUp: false,
  },
  vaultLog: [],
  expenses: [],
}

export function loanInterest(loan: Pick<Loan, "principal" | "ratePct" | "termMonths">) {
  return Math.round(loan.principal * (loan.ratePct / 100) * (loan.termMonths / 12))
}

export function loanTotalDue(loan: Pick<Loan, "principal" | "ratePct" | "termMonths">) {
  return loan.principal + loanInterest(loan)
}

export function loanStatus(loan: Loan, reference = TODAY): LoanStatus {
  const total = loanTotalDue(loan)
  if (loan.repaid >= total) return "settled"
  if (new Date(loan.dueAt).getTime() < reference.getTime()) return "overdue"
  if (loan.repaid > 0) return "partial"
  return "active"
}
