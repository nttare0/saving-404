import { useState } from "react"
import { toast } from "sonner"
import { Check, Copy, Link2, Loader2, RefreshCw, Share2, UserPlus, UsersRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Circle } from "@/lib/data"
import { useWorkspace } from "@/store/workspace"

const emeraldButton =
  "bg-emerald-600 text-white shadow-none hover:bg-emerald-700 focus-visible:ring-emerald-500/40 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
const emeraldGhost =
  "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-200"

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
      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <UserPlus className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">Invite people to this circle</p>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  No approval
                </span>
              </div>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Create a short code anyone can use to open this circle&apos;s shared ledger. Your
                goal, budget and other circles stay private.
              </p>
              {error ? (
                <p role="alert" className="mt-2 text-xs font-medium text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          </div>
          <Button className={`h-10 shrink-0 gap-1.5 ${emeraldButton}`} onClick={createCode} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
            {busy ? "Creating code…" : "Create a join code"}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-500/20 bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-500/15 bg-emerald-500/[0.045] px-4 py-3.5 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <UsersRound className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium">Invite link is open</p>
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

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-dashed border-emerald-500/35 bg-emerald-500/[0.04] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-700/80 dark:text-emerald-300/80">
                Join code
              </p>
              <code className="mt-0.5 block truncate font-mono text-[19px] font-semibold tracking-[0.18em] text-emerald-900 dark:text-emerald-100">
                {code}
              </code>
            </div>
            <Button
              variant="ghost"
              className={`h-9 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs ${emeraldGhost}`}
              onClick={() => copy(code ?? "", "code")}
            >
              {copied === "code" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied === "code" ? "Copied" : "Copy"}
            </Button>
          </div>
          <Button className={`h-auto min-h-11 flex-1 gap-1.5 sm:flex-none ${emeraldButton}`} onClick={shareLink}>
            <Share2 className="size-4" />
            Share link
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/30 px-3.5 py-2.5">
          <span className="truncate font-mono text-xs text-muted-foreground">{link}</span>
          <button
            type="button"
            onClick={() => copy(link, "link")}
            className={`shrink-0 rounded text-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${emeraldGhost}`}
          >
            {copied === "link" ? "Link copied" : "Copy invite link"}
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="px-4 pb-4 text-xs font-medium text-amber-700 dark:text-amber-300 sm:px-5">
          {error}
        </p>
      ) : null}
    </div>
  )
}
