import type { Circle, Contribution, Loan, Member, Payout, Workspace } from "@/lib/data"
import { supabase } from "@/lib/supabase"

export type SharedGroupRow = {
  id: string
  owner_id?: string
  name: string
  join_code: string
  data: unknown
  updated_at: string
  role?: "owner" | "member"
  member_count?: number
}

export type GroupBundle = {
  circle: Circle
  members: Member[]
  contributions: Contribution[]
  payouts: Payout[]
  loans: Loan[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isCircle(value: unknown): value is Circle {
  if (!isRecord(value)) return false
  if (typeof value.id !== "string" || typeof value.name !== "string") return false
  if (typeof value.contribution !== "number" || !Array.isArray(value.memberIds)) return false
  if (!Array.isArray(value.cycles) || !isRecord(value.nextPayout)) return false
  return true
}

function arrayOf<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function groupError(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes("no group found")) return "No group matches that code."
  if (lower.includes("not a member")) return "You are not a member of that group."
  if (lower.includes("sign in required")) return "Sign in to join a group."
  if (lower.includes("permission denied") || lower.includes("row-level security")) {
    return "You don't have access to that group."
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Couldn't reach the server. Check your connection and try again."
  }
  return message
}

function firstRow(data: unknown): SharedGroupRow | null {
  if (Array.isArray(data)) return (data[0] as SharedGroupRow | undefined) ?? null
  return isRecord(data) ? (data as SharedGroupRow) : null
}

/**
 * Build the shared payload for one circle. Only the circle's own ledger is
 * included, so personal goals, budget, and other circles stay private.
 */
export function buildGroupBundle(workspace: Workspace, circle: Circle): GroupBundle {
  const memberIds = new Set(circle.memberIds)
  // The group id, join code and live member count belong to the group row, not
  // to the ledger payload. Leaving them out keeps a member-count refresh from
  // looking like an edit that needs to be pushed back.
  const sharedCircle: Circle = { ...circle }
  delete sharedCircle.sharedGroupId
  delete sharedCircle.sharedJoinCode
  delete sharedCircle.sharedMemberCount
  return {
    circle: sharedCircle,
    members: workspace.members.filter((member) => memberIds.has(member.id)),
    contributions: workspace.contributions.filter((entry) => entry.circleId === circle.id),
    payouts: workspace.payouts.filter((entry) => entry.circleId === circle.id),
    loans: workspace.loans.filter((entry) => entry.circleId === circle.id),
  }
}

export function groupBundleSignature(bundle: GroupBundle) {
  const circle: Circle = { ...bundle.circle }
  delete circle.sharedGroupId
  delete circle.sharedJoinCode
  delete circle.sharedMemberCount
  return JSON.stringify({ ...bundle, circle })
}

export function isGroupBundle(value: unknown): value is GroupBundle {
  if (!isRecord(value) || !isCircle(value.circle)) return false
  if (!Array.isArray(value.members) || !Array.isArray(value.contributions)) return false
  if (!Array.isArray(value.payouts) || !Array.isArray(value.loans)) return false
  return true
}

export function bundleFromSharedGroup(row: SharedGroupRow): GroupBundle | null {
  if (!isRecord(row.data) || !isCircle(row.data.circle)) return null
  const circle = row.data.circle
  return {
    circle: {
      ...circle,
      sharedGroupId: row.id,
      sharedJoinCode: row.join_code,
      sharedMemberCount: row.member_count,
    },
    members: arrayOf<Member>(row.data.members).filter(
      (member) => isRecord(member) && typeof member.id === "string",
    ),
    contributions: arrayOf<Contribution>(row.data.contributions).filter(
      (entry) => isRecord(entry) && entry.circleId === circle.id,
    ),
    payouts: arrayOf<Payout>(row.data.payouts).filter(
      (entry) => isRecord(entry) && entry.circleId === circle.id,
    ),
    loans: arrayOf<Loan>(row.data.loans).filter(
      (entry) => isRecord(entry) && entry.circleId === circle.id,
    ),
  }
}

/**
 * Merge one shared group into a workspace. Group entries are replaced, while
 * personal goals, budget, and unrelated circles are left alone.
 */
export function mergeGroupBundle(workspace: Workspace, bundle: GroupBundle): Workspace {
  const circleId = bundle.circle.id
  const memberMap = new Map(workspace.members.map((member) => [member.id, member]))
  for (const member of bundle.members) memberMap.set(member.id, member)
  const existing = workspace.circles.find((circle) => circle.id === circleId)
  const circle: Circle = {
    ...bundle.circle,
    sharedGroupId: bundle.circle.sharedGroupId ?? existing?.sharedGroupId,
    sharedJoinCode: bundle.circle.sharedJoinCode ?? existing?.sharedJoinCode,
    sharedMemberCount: bundle.circle.sharedMemberCount ?? existing?.sharedMemberCount,
  }

  return {
    ...workspace,
    members: Array.from(memberMap.values()),
    circles: existing
      ? workspace.circles.map((item) => (item.id === circleId ? circle : item))
      : [...workspace.circles, circle],
    contributions: [
      ...workspace.contributions.filter((entry) => entry.circleId !== circleId),
      ...bundle.contributions,
    ],
    payouts: [
      ...workspace.payouts.filter((entry) => entry.circleId !== circleId),
      ...bundle.payouts,
    ],
    loans: [
      ...workspace.loans.filter((entry) => entry.circleId !== circleId),
      ...bundle.loans,
    ],
  }
}

export async function createSharedGroup(name: string) {
  if (!supabase) return { group: null, error: "Accounts are not configured." as string | null }
  const { data, error } = await supabase.rpc("create_group", { p_name: name })
  if (error) return { group: null, error: groupError(error.message) }
  const group = firstRow(data)
  return { group, error: group ? null : ("The group could not be created." as string | null) }
}

export async function joinSharedGroupByCode(code: string) {
  if (!supabase) return { group: null, error: "Accounts are not configured." as string | null }
  const { data, error } = await supabase.rpc("join_group", { p_code: code.trim().toUpperCase() })
  if (error) return { group: null, error: groupError(error.message) }
  const group = firstRow(data)
  return { group, error: group ? null : ("No group matches that code." as string | null) }
}

export async function listSharedGroups() {
  if (!supabase) return { groups: [] as SharedGroupRow[], error: null as string | null }
  const { data, error } = await supabase.rpc("list_my_groups")
  if (error) return { groups: [], error: groupError(error.message) }
  const groups = (Array.isArray(data) ? data : []) as SharedGroupRow[]
  return { groups, error: null as string | null }
}

export async function saveSharedGroupData(groupId: string, bundle: GroupBundle) {
  if (!supabase) return { error: "Accounts are not configured." as string | null }
  const { error } = await supabase.rpc("update_group_data", {
    p_group_id: groupId,
    p_data: bundle as unknown as Record<string, unknown>,
  })
  return { error: error ? groupError(error.message) : null }
}
