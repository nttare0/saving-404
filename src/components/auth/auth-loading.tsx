import { Loader2 } from "lucide-react"
import { Logo } from "@/components/layout/logo"

export function AuthLoading({ label = "Opening your account…" }: { label?: string }) {
  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <header className="px-4 pt-5 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-20">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>{label}</span>
        </div>
      </main>
    </div>
  )
}
