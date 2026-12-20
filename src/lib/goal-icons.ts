import {
  Car,
  Gift,
  GraduationCap,
  Home,
  Laptop,
  Plane,
  Shield,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react"

export const goalIconChoices: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "shield", label: "Emergency", icon: Shield },
  { id: "laptop", label: "Laptop", icon: Laptop },
  { id: "plane", label: "Travel", icon: Plane },
  { id: "wallet", label: "Savings", icon: Wallet },
  { id: "home", label: "Home", icon: Home },
  { id: "car", label: "Car", icon: Car },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "gift", label: "Gift", icon: Gift },
]

export const goalIconMap: Record<string, LucideIcon> = Object.fromEntries(
  goalIconChoices.map((choice) => [choice.id, choice.icon]),
)

export function goalIcon(name?: string) {
  return goalIconMap[name ?? ""] ?? Target
}
