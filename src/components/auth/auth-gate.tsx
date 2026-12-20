import { useLocation } from "react-router-dom"
import { AuthLoading } from "@/components/auth/auth-loading"
import { useAuth } from "@/components/auth/auth-provider"
import { AuthPage } from "@/pages/auth"
import { ResetPasswordPage } from "@/pages/reset-password"

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { configured, ready, session, recovering } = useAuth()
  const location = useLocation()

  if (!configured) return children
  if (!ready) return <AuthLoading />
  if (recovering || (location.pathname === "/reset-password" && session)) {
    return <ResetPasswordPage />
  }
  if (!session) {
    return <AuthPage defaultMode={location.pathname === "/reset-password" ? "reset" : "signin"} />
  }
  return children
}
