import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { ArrowRight, KeyRound, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useWorkspace } from "@/store/workspace"

const emeraldButton =
  "bg-emerald-600 text-white shadow-none hover:bg-emerald-700 focus-visible:ring-emerald-500/40 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"

export function JoinGroupDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const { joinGroup } = useWorkspace()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setCode("")
    setError(null)
    setBusy(false)
  }, [open])

  const normalized = code.trim().toUpperCase()
  const canSubmit = normalized.length >= 4 && !busy

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!canSubmit) return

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
    onOpenChange(false)
    if (result.circleId) navigate(`/circles/${result.circleId}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl border-border/80 p-0 sm:max-w-[440px]">
        <form onSubmit={submit}>
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-left">
            <DialogTitle className="flex items-center gap-2 text-[17px] tracking-[-0.02em]">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                <KeyRound className="size-4" />
              </span>
              Join a group
            </DialogTitle>
            <DialogDescription>
              Enter the code a member shared with you. Any account can join — no invitation or
              approval needed.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-5 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="join-group-code">Group code</Label>
              <Input
                id="join-group-code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase())
                  setError(null)
                }}
                placeholder="A1B2C3D4"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={12}
                aria-describedby={error ? "join-group-error" : "join-group-hint"}
                className="h-11 border-emerald-500/25 bg-emerald-500/[0.03] text-center font-mono text-lg tracking-[0.18em] focus-visible:border-emerald-500/50 focus-visible:ring-emerald-500/30"
              />
              <p id="join-group-hint" className="text-xs leading-relaxed text-muted-foreground">
                It is the short code on the group&apos;s invite card, usually 8 characters.
              </p>
              {error ? (
                <p
                  id="join-group-error"
                  role="alert"
                  aria-live="polite"
                  className="text-xs font-medium text-destructive"
                >
                  {error}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.035] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              Joining adds the group&apos;s circle and its ledger to your workspace. Your personal
              goals, budget, expenses and other circles stay private.
            </div>
          </div>

          <DialogFooter className="border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" className={`h-10 gap-1.5 ${emeraldButton}`} disabled={!canSubmit}>
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowRight className="size-4" />
              )}
              {busy ? "Joining…" : "Join group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
