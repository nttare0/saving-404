import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"
import { ArrowRight, Loader2, UsersRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "@/store/workspace"

export function JoinGroupPage() {
  const { code } = useParams()
  const navigate = useNavigate()
  const { joinGroup } = useWorkspace()
  const started = useRef(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function join() {
    const normalized = (code ?? "").trim().toUpperCase()
    if (normalized.length < 4) {
      setBusy(false)
      setError("This invite link is missing a group code.")
      return
    }

    setBusy(true)
    setError(null)
    const result = await joinGroup(normalized)
    setBusy(false)

    if (result.error) {
      setError(result.error)
      return
    }

    toast.success("You joined the group", {
      description: "Its circle and ledger are now in your workspace.",
    })
    if (result.circleId) navigate(`/circles/${result.circleId}`, { replace: true })
    else navigate("/circles", { replace: true })
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    void join()
    // The code only changes when a different invite link is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center">
      <div className="w-full rounded-2xl border border-border/80 bg-card p-6 text-center sm:p-8">
        <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
          <UsersRound className="size-5" />
        </span>

        {busy ? (
          <>
            <h1 className="mt-4 text-[17px] font-semibold tracking-[-0.02em]">Joining the group…</h1>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Opening its shared ledger
            </p>
          </>
        ) : error ? (
          <>
            <h1 className="mt-4 text-[17px] font-semibold tracking-[-0.02em]">
              This invite could not be opened
            </h1>
            <p role="alert" className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {error}
            </p>
            <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
              <Button className="h-10 gap-1.5 bg-emerald-600 text-white shadow-none hover:bg-emerald-700 focus-visible:ring-emerald-500/40 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400" onClick={() => void join()}>
                Try again
                <ArrowRight className="size-4" />
              </Button>
              <Button asChild variant="outline" className="h-10">
                <Link to="/circles">Go to circles</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              You can also enter the code manually from the circles page.
            </p>
          </>
        ) : null}
      </div>
    </div>
  )
}
