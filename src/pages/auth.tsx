import { useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  PiggyBank,
  ShieldCheck,
  UsersRound,
} from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/components/auth/auth-provider"

type Mode = "signin" | "signup" | "reset"
type Sent = "signup" | "reset" | null

const highlights = [
  {
    icon: PiggyBank,
    title: "Personal saving",
    detail: "Goals, deposits, and a monthly budget that stay yours.",
  },
  {
    icon: UsersRound,
    title: "Group saving",
    detail: "Circles, contributions, and loans kept on their own ledger.",
  },
  {
    icon: ShieldCheck,
    title: "Private to you",
    detail: "Your personal goals, budget and expenses stay private.",
  },
]

export function AuthPage({ defaultMode = "signin" }: { defaultMode?: Mode }) {
  const { signIn, signUp, sendPasswordReset, resendConfirmation } = useAuth()
  const [mode, setMode] = useState<Mode>(defaultMode)
  const [sent, setSent] = useState<Sent>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmationNeeded, setConfirmationNeeded] = useState(false)
  const [busy, setBusy] = useState(false)

  function changeMode(next: Mode) {
    setMode(next)
    setSent(null)
    setError(null)
    setNotice(null)
    setConfirmationNeeded(false)
    setPassword("")
    setConfirm("")
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.includes("@")) {
      setError("Enter a valid email address.")
      return
    }
    if (mode !== "reset" && password.length < 6) {
      setError("Use a password with at least 6 characters.")
      return
    }
    if (mode === "signup" && password !== confirm) {
      setError("The passwords don't match.")
      return
    }

    setBusy(true)
    try {
      if (mode === "signin") {
        const result = await signIn(cleanEmail, password)
        if (result.error) {
          setError(result.error)
          setConfirmationNeeded(Boolean(result.needsConfirmation))
          return
        }
        setConfirmationNeeded(false)
        return
      }
      if (mode === "signup") {
        const result = await signUp(cleanEmail, password)
        if (result.error) {
          setError(result.error)
          return
        }
        if (result.needsConfirmation) setSent("signup")
        return
      }
      const result = await sendPasswordReset(cleanEmail)
      if (result.error) {
        setError(result.error)
        return
      }
      setSent("reset")
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const result = await resendConfirmation(email.trim().toLowerCase())
      if (result.error) {
        setError(result.error)
      } else {
        setNotice("A fresh confirmation email is on its way.")
        setConfirmationNeeded(false)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 pt-5 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px] lg:gap-16">
        <section className="space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground">Personal saving · Group saving</p>
            <h1 className="max-w-lg text-[30px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[38px]">
              Your money, in two clear places.
            </h1>
            <p className="max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              Keep personal goals and your budget separate from circles and group loans. Sign in once and
              pick up on any device.
            </p>
          </div>

          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/60 p-3.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <item.icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="w-full rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
          {sent ? (
            <div className="space-y-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Mail className="size-5" />
              </span>
              <div className="space-y-2">
                <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Check your email</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {sent === "signup"
                    ? `We sent a confirmation link to ${email}. Open it, then come back and sign in.`
                    : `If an account exists for ${email}, a password reset link is on its way.`}
                </p>
              </div>
              {notice ? (
                <p className="flex items-start gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  {notice}
                </p>
              ) : null}
              {error ? (
                <p className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>
              ) : null}
              <div className="space-y-2">
                {sent === "signup" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 w-full"
                    onClick={resend}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                    Resend confirmation
                  </Button>
                ) : null}
                <Button type="button" className="h-10 w-full" onClick={() => changeMode("signin")}>
                  Back to sign in
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="text-[22px] font-semibold tracking-[-0.03em]">
                  {mode === "signin"
                    ? "Welcome back"
                    : mode === "signup"
                      ? "Create your account"
                      : "Reset your password"}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {mode === "signin"
                    ? "Sign in to open your workspace."
                    : mode === "signup"
                      ? "Start with an empty workspace. Only your data is stored."
                      : "We’ll email you a link to choose a new password."}
                </p>
              </div>

              {mode !== "reset" ? (
                <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-border/70 bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => changeMode("signin")}
                    aria-pressed={mode === "signin"}
                    className={
                      mode === "signin"
                        ? "h-8 rounded-md bg-card text-sm font-medium text-foreground shadow-sm"
                        : "h-8 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                    }
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => changeMode("signup")}
                    aria-pressed={mode === "signup"}
                    className={
                      mode === "signup"
                        ? "h-8 rounded-md bg-card text-sm font-medium text-foreground shadow-sm"
                        : "h-8 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                    }
                  >
                    Create account
                  </button>
                </div>
              ) : null}

              <form onSubmit={submit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="auth-email">Email</Label>
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-11"
                    required
                  />
                </div>

                {mode !== "reset" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-password">Password</Label>
                    <Input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      className="h-11"
                      minLength={6}
                      required
                    />
                  </div>
                ) : null}

                {mode === "signup" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-confirm">Confirm password</Label>
                    <Input
                      id="auth-confirm"
                      type="password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                      className="h-11"
                      minLength={6}
                      required
                    />
                  </div>
                ) : null}

                {error ? (
                  <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                    {error}
                  </p>
                ) : null}

                {notice ? (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    {notice}
                  </p>
                ) : null}

                {confirmationNeeded ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 w-full"
                    onClick={resend}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                    Resend confirmation email
                  </Button>
                ) : null}

                <Button type="submit" className="h-10 w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                  {mode === "signin"
                    ? "Sign in"
                    : mode === "signup"
                      ? "Create account"
                      : "Send reset link"}
                  {!busy ? <ArrowRight className="size-4" /> : null}
                </Button>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                {mode === "signin" ? (
                  <button
                    type="button"
                    onClick={() => changeMode("reset")}
                    className="font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => changeMode("signin")}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to sign in
                  </button>
                )}
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5" />
                  Private to your account
                </span>
              </div>

              <p className="mt-5 border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">
                Your workspace follows your account and is cached on this device. Personal and group
                ledgers stay separate.
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
