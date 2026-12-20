import { useState } from "react"
import { ArrowRight, Loader2, LogOut } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { ProfileAvatar, profileAvatarSeed } from "@/components/common/profile-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/components/auth/auth-provider"
import { useWorkspace } from "@/store/workspace"
import { nameFromEmail } from "@/lib/format"

export function ProfileSetup({ email, userId }: { email: string; userId: string }) {
  const { workspace, updateProfile } = useWorkspace()
  const { signOut } = useAuth()
  const suggested = nameFromEmail(email || workspace.profile.email)
  const [name, setName] = useState(() => workspace.profile.name.trim() || suggested)
  const [busy, setBusy] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cleanName = name.replace(/\s+/g, " ").trim()
  const canSubmit = cleanName.length >= 2
  const seed = profileAvatarSeed(userId, email, cleanName)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (!canSubmit) {
      setError("Enter a name with at least 2 characters.")
      return
    }
    setBusy(true)
    try {
      updateProfile({
        name: cleanName,
        email: workspace.profile.email.trim() || email,
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    setError(null)
    setSigningOut(true)
    try {
      const result = await signOut()
      if (result.error) setError(result.error)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 pt-5 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-[540px] flex-1 items-center px-4 py-10">
        <section className="w-full rounded-2xl border border-border/80 bg-card p-5 sm:p-7">
          <div className="flex items-center gap-4">
            <ProfileAvatar seed={seed} name={cleanName || suggested} size="xl" className="size-16" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Finish your profile</p>
              <h1 className="mt-1 text-[23px] font-semibold leading-[1.15] tracking-[-0.035em]">
                What should we call you?
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Your name appears on your workspace and profile. We suggested one from{" "}
            <span className="font-medium text-foreground">{email || "your account email"}</span>, so
            you can continue in one tap. Your picture was generated for this account.
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="setup-name">Full name</Label>
              <Input
                id="setup-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setError(null)
                }}
                autoComplete="name"
                placeholder="e.g. Ntare"
                className="h-11"
                maxLength={60}
                required
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">You can change this later in Settings.</p>
                {cleanName.toLowerCase() !== suggested.toLowerCase() ? (
                  <button
                    type="button"
                    onClick={() => {
                      setName(suggested)
                      setError(null)
                    }}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Use “{suggested}”
                  </button>
                ) : null}
              </div>
            </div>

            {error ? (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="h-10 w-full" disabled={!canSubmit || busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Continue
              {!busy ? <ArrowRight className="size-4" /> : null}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
            <span className="min-w-0 truncate">Signed in as {email || "your account"}</span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
            >
              {signingOut ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />}
              Use another account
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
