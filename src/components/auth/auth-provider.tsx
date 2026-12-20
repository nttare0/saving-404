import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import type { Session, User } from "@supabase/supabase-js"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"

type AuthResult = { error: string | null; needsConfirmation?: boolean }

type AuthContextValue = {
  configured: boolean
  ready: boolean
  user: User | null
  session: Session | null
  recovering: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  resendConfirmation: (email: string) => Promise<AuthResult>
  sendPasswordReset: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
  signOut: () => Promise<AuthResult>
  clearRecovery: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const recoveryInUrl =
  typeof window !== "undefined" && window.location?.hash?.includes("type=recovery")

function redirectTo(path = "/") {
  if (typeof window === "undefined") return undefined
  return `${window.location.origin}${path}`
}

function currentPath() {
  if (typeof window === "undefined") return "/"
  const { pathname, search, hash } = window.location
  return `${pathname || "/"}${search}${hash}`
}

function friendlyAuthError(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes("invalid login credentials")) {
    return "That email and password don't match."
  }
  if (lower.includes("email not confirmed")) {
    return "Confirm your email first. Check your inbox for the link."
  }
  if (lower.includes("user already registered")) {
    return "An account with that email already exists. Try signing in."
  }
  if (lower.includes("password should be")) {
    return "Use a password with at least 6 characters."
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Too many attempts. Wait a moment, then try again."
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Couldn't reach the server. Check your connection and try again."
  }
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseConfigured)
  const [session, setSession] = useState<Session | null>(null)
  const [recovering, setRecovering] = useState(recoveryInUrl)

  useEffect(() => {
    if (!supabase) {
      setReady(true)
      return
    }

    let active = true
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setSession(data.session ?? null)
        setReady(true)
      })
      .catch(() => {
        if (active) setReady(true)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === "PASSWORD_RECOVERY") setRecovering(true)
      if (event === "SIGNED_OUT") setRecovering(false)
      setReady(true)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return {
      error: error ? friendlyAuthError(error.message) : null,
      needsConfirmation: Boolean(error?.message.toLowerCase().includes("email not confirmed")),
    }
  }, [])

  const signUp = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo(currentPath()) },
    })
    return {
      error: error ? friendlyAuthError(error.message) : null,
      needsConfirmation: !error && !data.session,
    }
  }, [])

  const resendConfirmation = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: redirectTo(currentPath()) },
    })
    return { error: error ? friendlyAuthError(error.message) : null }
  }, [])

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo("/reset-password"),
    })
    return { error: error ? friendlyAuthError(error.message) : null }
  }, [])

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { error } = await supabase.auth.updateUser({ password })
    if (!error) setRecovering(false)
    return { error: error ? friendlyAuthError(error.message) : null }
  }, [])

  const signOut = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return { error: "Accounts are not configured." }
    const { error } = await supabase.auth.signOut()
    return { error: error ? friendlyAuthError(error.message) : null }
  }, [])

  const clearRecovery = useCallback(() => setRecovering(false), [])

  const value = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      ready,
      user: session?.user ?? null,
      session,
      recovering,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      updatePassword,
      signOut,
      clearRecovery,
    }),
    [
      ready,
      session,
      recovering,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      updatePassword,
      signOut,
      clearRecovery,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used inside AuthProvider")
  return context
}
