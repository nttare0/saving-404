import {
  HandCoins,
  LayoutDashboard,
  Settings2,
  PiggyBank,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react"
import { GROUP_SAVING_ENABLED } from "@/lib/features"

export type NavItem = {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  description: string
  group?: "personal" | "shared"
}

const personalNav: NavItem[] = [
  { label: "Home", to: "/", icon: LayoutDashboard, end: true, description: "Savings, budget and recent deposits" },
  { label: "Savings", to: "/vault", icon: PiggyBank, description: "Goals and deposits" },
  { label: "Budget", to: "/budget", icon: WalletCards, description: "Limits and spending" },
]

const sharedNav: NavItem[] = [
  { label: "Circles", to: "/circles", icon: UsersRound, description: "Save together with people you trust", group: "shared" },
  { label: "Loans", to: "/loans", icon: HandCoins, description: "Lending, interest and repayments", group: "shared" },
]

export const primaryNav: NavItem[] = GROUP_SAVING_ENABLED ? [...personalNav, ...sharedNav] : personalNav

export const secondaryNav: NavItem[] = [
  { label: "Settings", to: "/settings", icon: Settings2, description: "Profile, theme and data" },
]

export const allNav = [...primaryNav, ...secondaryNav]
