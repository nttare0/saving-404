import {
  HandCoins,
  LayoutDashboard,
  Settings2,
  PiggyBank,
  Users,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react"
import { GROUP_SAVING_ENABLED } from "@/lib/features"

export type NavItem = {
  label: string
  shortLabel?: string
  to: string
  icon: LucideIcon
  end?: boolean
  description: string
  group?: "personal" | "shared"
}

export const personalNav: NavItem[] = [
  { label: "Home", to: "/", icon: LayoutDashboard, end: true, description: "Savings, budget and recent deposits", group: "personal" },
  { label: "Savings", to: "/vault", icon: PiggyBank, description: "Goals and deposits", group: "personal" },
  { label: "Budget", to: "/budget", icon: WalletCards, description: "Limits and spending", group: "personal" },
]

export const groupNav: NavItem[] = [
  { label: "Group saving", shortLabel: "Group", to: "/group", icon: Users, description: "Circles, contributions and payouts", group: "shared" },
  { label: "Circles", to: "/circles", icon: UsersRound, description: "Each circle and its members", group: "shared" },
  { label: "Loans", to: "/loans", icon: HandCoins, description: "Lending, interest and repayments", group: "shared" },
]

export const primaryNav: NavItem[] = GROUP_SAVING_ENABLED
  ? [...personalNav, ...groupNav]
  : personalNav

export const secondaryNav: NavItem[] = [
  { label: "Settings", to: "/settings", icon: Settings2, description: "Profile, theme and data" },
]

export const allNav = [...primaryNav, ...secondaryNav]
