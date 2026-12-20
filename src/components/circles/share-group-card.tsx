import { useState } from "react"
import { toast } from "sonner"
import { Check, Copy, Link2, Loader2, RefreshCw, Share2, UserPlus, UsersRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Circle } from "@/lib/data"
import { useWorkspace } from "@/store/workspace"

function copyText(value: string) {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    return Promise.reject(new Error("Clipboard unavailable"))
  }
  return navigator.clipboard.writeText(value)
}

export function ShareGroupCard({ circle }: { circle: Circle }) {
  const { shareCircle, refreshGroups } = useWorkspace()
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<"code" | "link" | null>(null)

  const code = circle.sharedJoinCode
  const shared = Boolean(circle.sharedGroupId && code)
  const link =
    code && typeof window !== "undefined" ? `${window.location.origin}/join/${code}` : ""

  async function createCode() {
    setBusy(true)
    setError(null)
    const result = await shareCircle(circle.id)
    setBusy(false)
    if (result.error) setError(result.error)
    if (result.code) toast.success("Join code ready", { description: "Anyone with an account can use it." })
  }

  async function copy(value: string, kind: "code" | "link") {
    try {
      await copyText(value)
      setCopied(kind)
      toast.success(kind === "code" ? "Code copied" : "Invite link copied")
      window.setTimeout(() => setCopied(null), 1600)
    } catch {
      toast.error("Copy did not work here", {
        description: kind === "code" ? "Select the code and copy it manually." : "Copy the code instead.",
      })
    }
  }

  async function shareLink() {
    if (!code || !link) return
    if (typeof navigator === "undefined" || !navigator.share) {
      await copy(link, "link")
      return
    }
    try {
      await navigator.share({
        title: `Join ${circle.name}`,
        text: `Join our saving circle on Saving 404. Use code ${code}.`,
        url: link,
      })
    } catch {
      // The share sheet was dismissed; nothing else to do.
    }
  }

  async function refresh() {
    setRefreshing(true)
    const message = await refreshGroups()
    setRefreshing(false)
    if (message) {
      toast.error("Could not refresh the group", { description: message })
      return
    }
    toast.success("Group refreshed")
  }

  if (!shared) {
    return (
      <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserPlus className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Invite people to this circle</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Create a short join code. Anyone with an account can use it to open this circle&apos;s
              shared ledger — no approval needed.
            </p>
            {error ? (
              <p role="alert" className="mt-2 text-xs font-medium text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        </div>
        <Button className="mt-3 h-10 gap-1.5" onClick={createCode} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
          {busy ? "Creating code…" : "Create a join code"}
        </Button>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/[0.035] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UsersRound className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium">Anyone with this code can join</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {typeof circle.sharedMemberCount === "number"
                ? `${circle.sharedMemberCount} ${circle.sharedMemberCount === 1 ? "account can" : "accounts can"} open this group`
                : "Share the code with the people in this circle."}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="h-8 gap-1 px-2 text-xs text-muted-foreground"
          onClick={refresh}
          disabled={refreshing}
        >
          <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="flex h-11 flex-1 items-center justify-center rounded-xl border border-primary/20 bg-card px-3 font-mono text-[20px] font-semibold tracking-[0.2em]">
          {code}
        </code>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-11 flex-1 gap-1.5 sm:flex-none"
            onClick={() => copy(code ?? "", "code")}
          >
            {copied === "code" ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied === "code" ? "Copied" : "Copy code"}
          </Button>
          <Button className="h-11 flex-1 gap-1.5 sm:flex-none" onClick={shareLink}>
            <Share2 className="size-4" />
            Share link
          </Button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate font-mono">{link}</span>
        <button
          type="button"
          onClick={() => copy(link, "link")}
          className="rounded font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {copied === "link" ? "Link copied" : "Copy invite link"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
