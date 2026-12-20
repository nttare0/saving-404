import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Plus, UserPlus, UsersRound } from "lucide-react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { MoneyInput } from "@/components/common/money-input"
import { MemberAvatar } from "@/components/common/member-avatar"
import { useWorkspace } from "@/store/workspace"
import { formatMoney } from "@/lib/format"

export function CircleDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (show: boolean) => void
}) {
  const { workspace, addCircle, addMember } = useWorkspace()
  const [name, setName] = useState("")
  const [purpose, setPurpose] = useState("")
  const [contribution, setContribution] = useState<number | "">("")
  const [cadence, setCadence] = useState<"monthly" | "weekly">("monthly")
  const [memberIds, setMemberIds] = useState<string[]>([])
  const [newName, setNewName] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const contentRef = useRef<HTMLDivElement>(null)

  function resetForm() {
    setName("")
    setPurpose("")
    setContribution("")
    setCadence("monthly")
    setMemberIds([])
    setNewName("")
    setNewPhone("")
  }

  useEffect(() => {
    if (open) resetForm()
  }, [open])

  const amount = typeof contribution === "number" ? contribution : 0
  const pot = amount * memberIds.length
  const canSubmit = name.trim().length > 2 && amount > 0 && memberIds.length > 1

  function toggleMember(id: string) {
    setMemberIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function addNewMember() {
    const trimmed = newName.trim()
    if (trimmed.length < 2) return
    const id = addMember({ name: trimmed, phone: newPhone.trim() })
    setMemberIds((current) => (current.includes(id) ? current : [...current, id]))
    setNewName("")
    setNewPhone("")
    toast.success("Member added", { description: `${trimmed} can now be added to a circle.` })
  }

  function submit(event: React.FormEvent, createAnother = false) {
    event.preventDefault()
    if (!canSubmit) return
    addCircle({
      name: name.trim(),
      purpose: purpose.trim() || "A new savings circle.",
      contribution: amount,
      cadence,
      memberIds,
    })
    toast.success("Circle created", {
      description: createAnother
        ? `${name.trim()} is ready. Add the next circle below.`
        : `${name.trim()} is ready with ${memberIds.length} members.`,
    })
    if (createAnother) {
      resetForm()
      contentRef.current?.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={contentRef}
        className="max-h-[92dvh] overflow-y-auto rounded-2xl border-border/80 p-0 sm:max-w-[520px]"
      >
        <form onSubmit={submit}>
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-left">
            <DialogTitle className="flex items-center gap-2 text-[17px] tracking-[-0.02em]">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UsersRound className="size-4" />
              </span>
              Start a savings circle
            </DialogTitle>
            <DialogDescription>
              Group saving is kept apart from your personal goals and budget.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-5 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="circle-name">Circle name</Label>
              <Input
                id="circle-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Kigali Weekend Circle"
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="circle-purpose">What is it for?</Label>
              <Textarea
                id="circle-purpose"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
                placeholder="A short note on the goal for this circle."
                className="min-h-[72px] resize-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="circle-contribution">Contribution</Label>
                <MoneyInput
                  id="circle-contribution"
                  value={contribution}
                  onValueChange={setContribution}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="circle-cadence">Cadence</Label>
                <Select value={cadence} onValueChange={(value) => setCadence(value as typeof cadence)}>
                  <SelectTrigger id="circle-cadence" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly" textValue="Monthly">
                      Monthly
                    </SelectItem>
                    <SelectItem value="weekly" textValue="Weekly">
                      Weekly
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Members</Label>
                <span className="text-xs text-muted-foreground">
                  {memberIds.length} selected · pot of {formatMoney(pot)}
                </span>
              </div>

              {workspace.members.length ? (
                <div className="grid max-h-[176px] gap-1 overflow-y-auto rounded-xl border border-border/70 p-1.5">
                  {workspace.members.map((member) => {
                    const checked = memberIds.includes(member.id)
                    return (
                      <label
                        key={member.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/60"
                      >
                        <Checkbox checked={checked} onCheckedChange={() => toggleMember(member.id)} />
                        <MemberAvatar name={member.name} tone={member.tone} size="xs" />
                        <span className="truncate">{member.name}</span>
                        {member.phone ? (
                          <span className="ml-auto hidden text-xs text-muted-foreground sm:block">
                            {member.phone}
                          </span>
                        ) : null}
                      </label>
                    )
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-border/80 px-3 py-3 text-sm text-muted-foreground">
                  No people yet. Add the first member below.
                </p>
              )}

              <div className="rounded-xl border border-border/70 bg-muted/20 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <UserPlus className="size-3.5" />
                  Add a person
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="Name"
                    className="h-9"
                    aria-label="New member name"
                  />
                  <Input
                    value={newPhone}
                    onChange={(event) => setNewPhone(event.target.value)}
                    placeholder="Phone (optional)"
                    className="h-9"
                    aria-label="New member phone"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9"
                    onClick={addNewMember}
                    disabled={newName.trim().length < 2}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {memberIds.length <= 1 ? (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Choose at least two members to start a circle.
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter className="border-t border-border/60 px-5 py-4">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={(event) => submit(event, true)}
              disabled={!canSubmit}
            >
              <Plus className="size-4" />
              Create &amp; add another
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              <Plus className="size-4" />
              Create circle
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
