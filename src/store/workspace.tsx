import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  type BudgetCategory,
  type BudgetState,
  type Circle,
  type Contribution,
  type Expense,
  type Framework,
  type Goal,
  type Loan,
  type Member,
  type RolloverMode,
  type VaultEntry,
  type Workspace,
  loanTotalDue,
  emptyWorkspace,
} from "@/lib/data"
import { AuthLoading } from "@/components/auth/auth-loading"
import { ProfileSetup } from "@/components/auth/profile-setup"
import { useAuth } from "@/components/auth/auth-provider"
import { supabase } from "@/lib/supabase"

const STORAGE_KEY = "saving-404:workspace:v3"
const USER_CACHE_PREFIX = "saving-404:workspace:v4:"
const OLD_STORAGE_KEYS = ["saving-404:workspace:v2", "saving-404:workspace:v1"]

export type CloudStatus = "local" | "loading" | "saving" | "synced" | "error"
export type CloudSyncState = {
  status: CloudStatus
  lastSavedAt: string | null
  error: string | null
}

type NewContribution = {
  circleId: string
  memberId: string
  amount: number
  method: Contribution["method"]
}

type NewLoan = {
  borrowerName: string
  memberId?: string
  circleId?: string
  principal: number
  ratePct: number
  termMonths: number
  purpose: string
}

type NewCircle = {
  name: string
  purpose: string
  contribution: number
  cadence: Circle["cadence"]
  memberIds: string[]
}

type NewCategory = {
  name: string
  bucket: BudgetCategory["bucket"]
  cap: number
  spent: number
  icon?: string
}

type NewGoal = {
  name: string
  target: number
  deadline: string
  icon: string
}

type GoalPatch = Partial<Omit<Goal, "id" | "saved">>

type ExpenseInput = {
  categoryId: string
  amount: number
  note: string
}

type ExpensePatch = Partial<ExpenseInput>

type WorkspaceContextValue = {
  workspace: Workspace
  cloud: CloudSyncState
  retryCloudSync: () => void
  addContribution: (input: NewContribution) => void
  addLoan: (input: NewLoan) => void
  recordRepayment: (loanId: string, amount: number) => void
  addCircle: (input: NewCircle) => void
  updateBudget: (
    patch: Partial<Pick<BudgetState, "monthlyIncome" | "savingsTarget" | "rolloverMode" | "sweepUnused">>,
  ) => void
  setFramework: (framework: Framework) => void
  updateCategory: (id: string, patch: Partial<Omit<BudgetCategory, "id">>) => void
  addCategory: (input: NewCategory) => void
  removeCategory: (id: string) => void
  addMember: (input: Omit<Member, "id" | "tone"> & { tone?: Member["tone"] }) => string
  addExpense: (input: ExpenseInput) => void
  updateExpense: (id: string, patch: ExpensePatch) => void
  removeExpense: (id: string) => void
  addToGoal: (goalId: string, amount: number) => void
  withdrawFromGoal: (goalId: string, amount: number) => void
  sweepToSavings: (amount: number) => void
  addGoal: (input: NewGoal) => void
  updateGoal: (id: string, patch: GoalPatch) => void
  removeGoal: (id: string) => void
  updateProfile: (patch: Partial<Workspace["profile"]>) => void
  updateVault: (patch: Partial<Workspace["vault"]>) => void
  importWorkspace: (raw: unknown) => boolean
  resetWorkspace: () => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function looksLikeWorkspace(value: unknown): value is Workspace {
  if (!isRecord(value)) return false
  if (!isRecord(value.profile) || typeof value.profile.name !== "string") return false
  if (!isRecord(value.budget) || !Array.isArray(value.budget.categories)) return false
  if (!Array.isArray(value.goals) || !Array.isArray(value.vaultLog)) return false
  if (!isRecord(value.vault) || typeof value.vault.monthlyAmount !== "number") return false
  if (!Array.isArray(value.circles) || !Array.isArray(value.members)) return false
  if (!Array.isArray(value.contributions) || !Array.isArray(value.loans)) return false
  if (!Array.isArray(value.payouts)) return false
  return true
}

function normalizeWorkspace(parsed: Workspace): Workspace {
  // Older workspaces kept savings as budget categories. Savings now live on the
  // goals ledger, so fold the old caps into a single monthly target and drop the
  // duplicate categories.
  const legacySavings = parsed.budget.categories.filter((category) => category.bucket === "savings")
  const legacyTarget = legacySavings.reduce((total, category) => total + category.cap, 0)
  const savingsTarget =
    (parsed.budget as Partial<BudgetState>).savingsTarget ??
    legacyTarget ??
    Math.round((parsed.budget.monthlyIncome * 0.2) / 1000) * 1000
  const categories = parsed.budget.categories.filter((category) => category.bucket !== "savings")

  return {
    ...parsed,
    profile: {
      ...parsed.profile,
      role: parsed.profile.role === "Workspace owner" ? "Personal saver" : parsed.profile.role,
    },
    budget: {
      ...parsed.budget,
      savingsTarget: savingsTarget || Math.round((parsed.budget.monthlyIncome * 0.2) / 1000) * 1000,
      categories,
    },
    vault: parsed.vault ?? emptyWorkspace.vault,
    vaultLog: parsed.vaultLog ?? emptyWorkspace.vaultLog,
    expenses: parsed.expenses ?? [],
  }
}

function readWorkspaceValue(raw: string | null): Workspace | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return looksLikeWorkspace(parsed) ? normalizeWorkspace(parsed) : null
  } catch {
    return null
  }
}

function purgeOldKeys() {
  if (typeof window === "undefined") return
  // Earlier builds shipped seeded demo data under these keys. Drop it rather
  // than migrating it into the empty-first workspace.
  for (const key of OLD_STORAGE_KEYS) window.localStorage.removeItem(key)
}

function loadLegacyWorkspace(): Workspace | null {
  if (typeof window === "undefined") return null
  purgeOldKeys()
  return readWorkspaceValue(window.localStorage.getItem(STORAGE_KEY))
}

function readUserCache(userId: string): { workspace: Workspace; pending: boolean } | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(`${USER_CACHE_PREFIX}${userId}`)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (isRecord(parsed) && looksLikeWorkspace(parsed.workspace)) {
      return {
        workspace: normalizeWorkspace(parsed.workspace),
        pending: Boolean(parsed.pending),
      }
    }
    // Tolerate an early cache format that stored the workspace directly.
    if (looksLikeWorkspace(parsed)) {
      return { workspace: normalizeWorkspace(parsed), pending: true }
    }
  } catch {
    // Ignore a corrupt cache; the cloud copy is authoritative.
  }
  return null
}

function writeUserCache(userId: string, workspace: Workspace, pending: boolean) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      `${USER_CACHE_PREFIX}${userId}`,
      JSON.stringify({ workspace, pending }),
    )
  } catch {
    // Storage can be unavailable in private contexts; the in-memory session still works.
  }
}

function writeLocalWorkspace(workspace: Workspace) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
  } catch {
    // Storage can be unavailable in private contexts; the in-memory session still works.
  }
}

function completeLegacyMigration() {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage failures.
  }
}

function rebalance(categories: BudgetCategory[], income: number): BudgetCategory[] {
  const shares = { needs: 0.5, wants: 0.3 }
  const spendingCategories = categories.filter((category) => category.bucket !== "savings")
  const capsByBucket = spendingCategories.reduce(
    (totals, category) => {
      if (category.bucket === "needs" || category.bucket === "wants") {
        totals[category.bucket] += category.cap
      }
      return totals
    },
    { needs: 0, wants: 0 },
  )

  return categories.map((category) => {
    if (category.bucket === "savings") return category
    const bucketCap = capsByBucket[category.bucket]
    const share =
      bucketCap > 0
        ? category.cap / bucketCap
        : 1 / Math.max(1, spendingCategories.filter((c) => c.bucket === category.bucket).length)
    return {
      ...category,
      cap: Math.round((income * shares[category.bucket] * share) / 1000) * 1000,
    }
  })
}

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

const tones: Member["tone"][] = ["violet", "blue", "teal", "amber", "rose", "slate", "indigo", "emerald"]

function cloudErrorMessage(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Couldn't reach Supabase. Your changes are still saved on this device."
  }
  if (lower.includes("permission") || lower.includes("row-level security")) {
    return "Supabase rejected this account's workspace access."
  }
  return message
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [workspace, setWorkspace] = useState<Workspace>(() => {
    const cached = userId ? readUserCache(userId) : null
    return cached?.workspace ?? (userId ? emptyWorkspace : loadLegacyWorkspace() ?? emptyWorkspace)
  })
  const [cloud, setCloud] = useState<CloudSyncState>(() => ({
    status: userId ? "loading" : "local",
    lastSavedAt: null,
    error: null,
  }))
  const [cloudReady, setCloudReady] = useState(false)
  const [hydrateNonce, setHydrateNonce] = useState(0)
  const hydratedRef = useRef(false)
  const lastSyncedRef = useRef("")
  const workspaceRef = useRef(workspace)
  const saveSeq = useRef(0)
  workspaceRef.current = workspace

  useEffect(() => {
    let cancelled = false
    hydratedRef.current = false
    saveSeq.current += 1

    if (!userId || !supabase) {
      setCloud({ status: "local", lastSavedAt: null, error: null })
      setCloudReady(false)
      hydratedRef.current = true
      return
    }

    setCloud((current) => ({ ...current, status: "loading", error: null }))
    const cached = readUserCache(userId)
    const client = supabase

    void (async () => {
      const { data, error } = await client
        .from("workspaces")
        .select("data, updated_at")
        .eq("user_id", userId)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        const fallback = cached?.workspace ?? loadLegacyWorkspace()
        if (fallback) setWorkspace(fallback)
        setCloud({ status: "error", lastSavedAt: null, error: cloudErrorMessage(error.message) })
        setCloudReady(false)
        hydratedRef.current = true
        return
      }

      const record = data as { data: unknown; updated_at: string } | null
      const remote = record && looksLikeWorkspace(record.data) ? normalizeWorkspace(record.data) : null

      if (record && !remote) {
        const fallback = cached?.workspace ?? loadLegacyWorkspace()
        if (fallback) setWorkspace(fallback)
        setCloud({
          status: "error",
          lastSavedAt: null,
          error: "The cloud workspace could not be read. Your local copy is still here.",
        })
        setCloudReady(false)
        hydratedRef.current = true
        return
      }

      if (remote && !cached?.pending) {
        lastSyncedRef.current = JSON.stringify(remote)
        writeUserCache(userId, remote, false)
        setWorkspace(remote)
        completeLegacyMigration()
        setCloud({ status: "synced", lastSavedAt: record?.updated_at ?? null, error: null })
        setCloudReady(true)
        hydratedRef.current = true
        return
      }

      const seed = cached?.workspace ?? remote ?? loadLegacyWorkspace() ?? emptyWorkspace
      setWorkspace(seed)
      const { error: saveError } = await client
        .from("workspaces")
        .upsert({ user_id: userId, data: seed }, { onConflict: "user_id" })

      if (cancelled) return

      if (saveError) {
        writeUserCache(userId, seed, true)
        setCloud({ status: "error", lastSavedAt: null, error: cloudErrorMessage(saveError.message) })
        setCloudReady(false)
        hydratedRef.current = true
        return
      }

      lastSyncedRef.current = JSON.stringify(seed)
      writeUserCache(userId, seed, false)
      completeLegacyMigration()
      setCloud({ status: "synced", lastSavedAt: new Date().toISOString(), error: null })
      setCloudReady(true)
      hydratedRef.current = true
    })()

    return () => {
      cancelled = true
    }
  }, [userId, hydrateNonce])

  useEffect(() => {
    if (!userId) {
      writeLocalWorkspace(workspace)
      return
    }
    if (!hydratedRef.current) return

    const serialized = JSON.stringify(workspace)

    if (cloudReady && serialized === lastSyncedRef.current) {
      writeUserCache(userId, workspace, false)
      setCloud((current) =>
        current.status === "saving" ? { ...current, status: "synced", error: null } : current,
      )
      return
    }

    writeUserCache(userId, workspace, true)
    if (!cloudReady || !supabase) return
    const client = supabase

    setCloud((current) => ({ ...current, status: "saving", error: null }))
    const seq = ++saveSeq.current
    const timer = window.setTimeout(async () => {
      const { error } = await client
        .from("workspaces")
        .upsert({ user_id: userId, data: workspace }, { onConflict: "user_id" })

      if (seq !== saveSeq.current) return

      if (error) {
        setCloud((current) => ({
          ...current,
          status: "error",
          error: cloudErrorMessage(error.message),
        }))
        return
      }

      lastSyncedRef.current = serialized
      const latest = workspaceRef.current
      const latestSerialized = JSON.stringify(latest)
      writeUserCache(userId, latest, latestSerialized !== serialized)
      setCloud((current) => ({
        ...current,
        status: latestSerialized === serialized ? "synced" : "saving",
        lastSavedAt: new Date().toISOString(),
        error: null,
      }))
    }, 650)

    return () => {
      window.clearTimeout(timer)
    }
  }, [workspace, cloudReady, userId])

  const retryCloudSync = useCallback(() => {
    setHydrateNonce((current) => current + 1)
  }, [])

  const addContribution = useCallback((input: NewContribution) => {
    setWorkspace((current) => {
      const circle = current.circles.find((item) => item.id === input.circleId)
      if (!circle) return current
      const cycle = circle.cycles[circle.cycles.length - 1]
      const contribution: Contribution = {
        id: makeId("ct"),
        circleId: input.circleId,
        memberId: input.memberId,
        amount: Math.max(0, Math.round(input.amount)),
        date: new Date().toISOString(),
        cycleKey: cycle?.key ?? "current",
        method: input.method,
      }
      return { ...current, contributions: [...current.contributions, contribution] }
    })
  }, [])

  const addLoan = useCallback((input: NewLoan) => {
    setWorkspace((current) => {
      const issuedAt = new Date()
      const dueAt = new Date(issuedAt)
      dueAt.setMonth(dueAt.getMonth() + input.termMonths)
      const loan: Loan = {
        id: makeId("ln"),
        borrowerName: input.borrowerName,
        memberId: input.memberId,
        circleId: input.circleId,
        principal: Math.max(0, Math.round(input.principal)),
        ratePct: Math.max(0, input.ratePct),
        termMonths: Math.max(1, Math.round(input.termMonths)),
        issuedAt: issuedAt.toISOString(),
        dueAt: dueAt.toISOString(),
        repaid: 0,
        purpose: input.purpose || "Member loan",
      }
      return { ...current, loans: [loan, ...current.loans] }
    })
  }, [])

  const recordRepayment = useCallback((loanId: string, amount: number) => {
    setWorkspace((current) => ({
      ...current,
      loans: current.loans.map((loan) => {
        if (loan.id !== loanId) return loan
        const total = loanTotalDue(loan)
        return { ...loan, repaid: Math.min(total, loan.repaid + Math.max(0, Math.round(amount))) }
      }),
    }))
  }, [])

  const addCircle = useCallback((input: NewCircle) => {
    setWorkspace((current) => {
      const now = new Date()
      const cycleDate = new Date(now.getFullYear(), now.getMonth(), Math.min(5, now.getDate()))
      const id = makeId("circle")
      const circle: Circle = {
        id,
        name: input.name,
        purpose: input.purpose,
        cadence: input.cadence,
        contribution: Math.max(0, Math.round(input.contribution)),
        memberIds: input.memberIds,
        adminId: input.memberIds[0] ?? "",
        color: ["violet", "blue", "emerald", "amber"][current.circles.length % 4],
        startedAt: now.toISOString(),
        cycles: [
          {
            key: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
            label: new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(now),
            date: cycleDate.toISOString(),
          },
        ],
        nextPayout: {
          memberId: input.memberIds[0] ?? "",
          date: new Date(now.getFullYear(), now.getMonth() + 1, 5).toISOString(),
          amount: Math.round(input.contribution * input.memberIds.length),
        },
        meeting: input.cadence === "weekly" ? "Every Sunday · 16:00" : "First Saturday · 10:00",
        status: "active",
      }
      return { ...current, circles: [...current.circles, circle] }
    })
  }, [])

  const updateBudget = useCallback(
    (
      patch: Partial<Pick<BudgetState, "monthlyIncome" | "savingsTarget" | "rolloverMode" | "sweepUnused">>,
    ) => {
      setWorkspace((current) => ({
        ...current,
        budget: { ...current.budget, ...patch },
      }))
    },
    [],
  )

  const setFramework = useCallback((framework: Framework) => {
    setWorkspace((current) => ({
      ...current,
      budget: {
        ...current.budget,
        framework,
        savingsTarget:
          framework === "50/30/20"
            ? Math.round((current.budget.monthlyIncome * 0.2) / 1000) * 1000
            : current.budget.savingsTarget,
        categories:
          framework === "50/30/20"
            ? rebalance(current.budget.categories, current.budget.monthlyIncome)
            : current.budget.categories,
      },
    }))
  }, [])

  const updateCategory = useCallback((id: string, patch: Partial<Omit<BudgetCategory, "id">>) => {
    setWorkspace((current) => ({
      ...current,
      budget: {
        ...current.budget,
        categories: current.budget.categories.map((category) =>
          category.id === id ? { ...category, ...patch } : category,
        ),
      },
    }))
  }, [])

  const addCategory = useCallback((input: NewCategory) => {
    setWorkspace((current) => ({
      ...current,
      budget: {
        ...current.budget,
        categories: [
          ...current.budget.categories,
          {
            id: makeId("cat"),
            name: input.name,
            bucket: input.bucket,
            cap: Math.max(0, Math.round(input.cap)),
            spent: Math.max(0, Math.round(input.spent)),
            icon: input.icon ?? "wallet",
          },
        ],
      },
    }))
  }, [])

  const removeCategory = useCallback((id: string) => {
    setWorkspace((current) => ({
      ...current,
      budget: {
        ...current.budget,
        categories: current.budget.categories.filter((category) => category.id !== id),
      },
    }))
  }, [])

  const addMember = useCallback((input: Omit<Member, "id" | "tone"> & { tone?: Member["tone"] }) => {
    const id = makeId("member")
    setWorkspace((current) => {
      const member: Member = {
        id,
        name: input.name,
        phone: input.phone,
        tone: input.tone ?? tones[current.members.length % tones.length],
      }
      return { ...current, members: [...current.members, member] }
    })
    return id
  }, [])

  const addExpense = useCallback((input: ExpenseInput) => {
    const amount = Math.max(1, Math.round(input.amount))
    setWorkspace((current) => {
      if (!current.budget.categories.some((category) => category.id === input.categoryId)) {
        return current
      }
      const expense: Expense = {
        id: makeId("exp"),
        categoryId: input.categoryId,
        amount,
        note: input.note.trim(),
        date: new Date().toISOString(),
      }
      return {
        ...current,
        expenses: [expense, ...current.expenses],
        budget: {
          ...current.budget,
          categories: current.budget.categories.map((category) =>
            category.id === input.categoryId
              ? { ...category, spent: category.spent + amount }
              : category,
          ),
        },
      }
    })
  }, [])

  const updateExpense = useCallback((id: string, patch: ExpensePatch) => {
    setWorkspace((current) => {
      const existing = current.expenses.find((expense) => expense.id === id)
      if (!existing) return current
      const categoryId = patch.categoryId ?? existing.categoryId
      const amount = Math.max(1, Math.round(patch.amount ?? existing.amount))
      const note = (patch.note ?? existing.note).trim()
      return {
        ...current,
        expenses: current.expenses.map((expense) =>
          expense.id === id ? { ...expense, categoryId, amount, note } : expense,
        ),
        budget: {
          ...current.budget,
          categories: current.budget.categories.map((category) => {
            let spent = category.spent
            if (category.id === existing.categoryId) spent -= existing.amount
            if (category.id === categoryId) spent += amount
            return { ...category, spent: Math.max(0, spent) }
          }),
        },
      }
    })
  }, [])

  const removeExpense = useCallback((id: string) => {
    setWorkspace((current) => {
      const existing = current.expenses.find((expense) => expense.id === id)
      if (!existing) return current
      return {
        ...current,
        expenses: current.expenses.filter((expense) => expense.id !== id),
        budget: {
          ...current.budget,
          categories: current.budget.categories.map((category) =>
            category.id === existing.categoryId
              ? { ...category, spent: Math.max(0, category.spent - existing.amount) }
              : category,
          ),
        },
      }
    })
  }, [])

  const addToGoal = useCallback((goalId: string, amount: number) => {
    setWorkspace((current) => {
      const goal = current.goals.find((item) => item.id === goalId)
      if (!goal) return current
      const rounded = Math.max(0, Math.round(amount))
      const applied = Math.min(rounded, Math.max(0, goal.target - goal.saved))
      if (applied <= 0) return current
      const entry: VaultEntry = {
        id: makeId("vx"),
        goalId,
        amount: applied,
        date: new Date().toISOString(),
        source: "top-up",
      }
      return {
        ...current,
        goals: current.goals.map((item) =>
          item.id === goalId ? { ...item, saved: item.saved + applied } : item,
        ),
        vaultLog: [entry, ...current.vaultLog],
      }
    })
  }, [])

  const withdrawFromGoal = useCallback((goalId: string, amount: number) => {
    setWorkspace((current) => {
      const goal = current.goals.find((item) => item.id === goalId)
      if (!goal) return current
      const applied = Math.min(Math.max(0, Math.round(amount)), goal.saved)
      if (applied <= 0) return current
      const entry: VaultEntry = {
        id: makeId("vx"),
        goalId,
        amount: applied,
        date: new Date().toISOString(),
        source: "withdrawal",
      }
      return {
        ...current,
        goals: current.goals.map((item) =>
          item.id === goalId ? { ...item, saved: item.saved - applied } : item,
        ),
        vaultLog: [entry, ...current.vaultLog],
      }
    })
  }, [])

  const sweepToSavings = useCallback((amount: number) => {
    setWorkspace((current) => {
      let remaining = Math.max(0, Math.round(amount))
      if (remaining <= 0) return current
      const entries: VaultEntry[] = []
      const goals = current.goals.map((goal) => {
        if (remaining <= 0) return goal
        const room = Math.max(0, goal.target - goal.saved)
        const applied = Math.min(room, remaining)
        if (applied <= 0) return goal
        remaining -= applied
        entries.push({
          id: makeId("vx"),
          goalId: goal.id,
          amount: applied,
          date: new Date().toISOString(),
          source: "top-up",
        })
        return { ...goal, saved: goal.saved + applied }
      })
      if (!entries.length) return current
      return {
        ...current,
        goals,
        vaultLog: [...entries, ...current.vaultLog],
        lastSweep: new Date().toISOString().slice(0, 7),
      }
    })
  }, [])

  const addGoal = useCallback((input: NewGoal) => {
    setWorkspace((current) => ({
      ...current,
      goals: [
        ...current.goals,
        {
          id: makeId("goal"),
          name: input.name.trim(),
          target: Math.max(1, Math.round(input.target)),
          saved: 0,
          deadline: input.deadline,
          icon: input.icon,
        },
      ],
    }))
  }, [])

  const updateGoal = useCallback((id: string, patch: GoalPatch) => {
    setWorkspace((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              ...patch,
              name: patch.name?.trim() || goal.name,
              target:
                typeof patch.target === "number" ? Math.max(1, Math.round(patch.target)) : goal.target,
            }
          : goal,
      ),
    }))
  }, [])

  const removeGoal = useCallback((id: string) => {
    setWorkspace((current) => {
      const goal = current.goals.find((item) => item.id === id)
      if (!goal || goal.saved > 0) return current
      return {
        ...current,
        goals: current.goals.filter((item) => item.id !== id),
        vaultLog: current.vaultLog.filter((entry) => entry.goalId !== id),
      }
    })
  }, [])

  const updateProfile = useCallback((patch: Partial<Workspace["profile"]>) => {
    setWorkspace((current) => {
      const name = patch.name ?? current.profile.name
      const firstName = name.trim().split(/\s+/)[0] ?? ""
      return {
        ...current,
        profile: { ...current.profile, ...patch, firstName },
      }
    })
  }, [])

  const updateVault = useCallback((patch: Partial<Workspace["vault"]>) => {
    setWorkspace((current) => ({
      ...current,
      vault: { ...current.vault, ...patch },
    }))
  }, [])

  const importWorkspace = useCallback((raw: unknown) => {
    if (!looksLikeWorkspace(raw)) return false
    setWorkspace(normalizeWorkspace(raw))
    return true
  }, [])

  const resetWorkspace = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY)
    for (const key of OLD_STORAGE_KEYS) window.localStorage.removeItem(key)
    setWorkspace(emptyWorkspace)
  }, [])

  const value = useMemo(
    () => ({
      workspace,
      cloud,
      retryCloudSync,
      addContribution,
      addLoan,
      recordRepayment,
      addCircle,
      updateBudget,
      setFramework,
      updateCategory,
      addCategory,
      removeCategory,
      addMember,
      addExpense,
      updateExpense,
      removeExpense,
      addToGoal,
      withdrawFromGoal,
      sweepToSavings,
      addGoal,
      updateGoal,
      removeGoal,
      updateProfile,
      updateVault,
      importWorkspace,
      resetWorkspace,
    }),
    [
      workspace,
      cloud,
      retryCloudSync,
      addContribution,
      addLoan,
      recordRepayment,
      addCircle,
      updateBudget,
      setFramework,
      updateCategory,
      addCategory,
      removeCategory,
      addMember,
      addExpense,
      updateExpense,
      removeExpense,
      addToGoal,
      withdrawFromGoal,
      sweepToSavings,
      addGoal,
      updateGoal,
      removeGoal,
      updateProfile,
      updateVault,
      importWorkspace,
      resetWorkspace,
    ],
  )

  if (userId && cloud.status === "loading") {
    return <AuthLoading label="Opening your workspace…" />
  }

  if (userId && workspace.profile.name.trim().length < 2) {
    return (
      <WorkspaceContext.Provider value={value}>
        <ProfileSetup email={user?.email ?? ""} userId={userId} />
      </WorkspaceContext.Provider>
    )
  }

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider")
  return context
}

export type { NewCategory, NewCircle, NewContribution, NewLoan, RolloverMode }
