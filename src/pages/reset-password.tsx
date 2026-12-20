import { useState } from "react"
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/components/auth/auth-provider"

export function ResetPasswordPage() {
  const { updatePassword, clearRecovery } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError("Use a password with at least 6 characters.")
      return
    }
    if (password !== confirm) {
      setError("The passwords don't match.")
      return
    }
    setBusy(true)
    try {
      const result = await updatePassword(password)
      if (result.error) {
        setError(result.error)
        return
      }
      setDone(true)
      clearRecovery()
      toast.success("Password updated")
      window.setTimeout(() => navigate("/", { replace: true }), 400)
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
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <section className="w-full max-w-[420px] rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
          {done ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-9 text-emerald-600 dark:text-emerald-300" />
              <div className="space-y-1.5">
                <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Password updated</h1>
                <p className="text-sm text-muted-foreground">Opening your workspace…</p>
              </div>
              <Loader2 className="mx-auto size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Choose a new password</h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Use at least 6 characters. This changes the password for your Saving 404 account.
                </p>
              </div>
              <form onSubmit={submit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    className="h-11"
                    minLength={6}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    className="h-11"
                    minLength={6}
                    required
                  />
                </div>
                {error ? (
                  <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
                <Button type="submit" className="h-10 w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                  Save password
                  {!busy ? <ArrowRight className="size-4" /> : null}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => {
                  clearRecovery()
                  navigate("/", { replace: true })
                }}
                className="mt-4 w-full text-center text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Back to the app
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
