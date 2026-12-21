import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import {
  Check,
  Download,
  FileDown,
  Loader2,
  QrCode,
  Share2,
  UsersRound,
  UserRound,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useWorkspace } from "@/store/workspace"
import { GROUP_SAVING_ENABLED } from "@/lib/features"
import {
  createBackupPdf,
  defaultPdfSections,
  downloadBlob,
  pdfSectionOptions,
  pdfSubject,
  type PdfScope,
  type PdfSectionId,
} from "@/lib/pdf-backup"
import { cn } from "@/lib/utils"

function scopeFromKey(key: string): PdfScope {
  if (key.startsWith("circle:")) return { kind: "circle", circleId: key.slice(7) }
  return { kind: "personal" }
}

function scopeKey(scope: PdfScope) {
  return scope.kind === "circle" ? `circle:${scope.circleId}` : "personal"
}

export function BackupPdfDialog({
  open,
  onOpenChange,
  defaultCircleId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCircleId?: string
}) {
  const { workspace } = useWorkspace()
  const [scope, setScope] = useState<PdfScope>({ kind: "personal" })
  const [selected, setSelected] = useState<PdfSectionId[]>(defaultPdfSections({ kind: "personal" }))
  const [busy, setBusy] = useState<"download" | "share" | null>(null)
  const [canShare, setCanShare] = useState(false)

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function")
  }, [])

  useEffect(() => {
    if (!open) return
    const hasDefault =
      GROUP_SAVING_ENABLED && defaultCircleId
        ? workspace.circles.some((circle) => circle.id === defaultCircleId)
        : false
    const next: PdfScope = hasDefault
      ? { kind: "circle", circleId: defaultCircleId as string }
      : { kind: "personal" }
    setScope(next)
    setSelected(defaultPdfSections(next))
    setBusy(null)
    // Only reset when the dialog opens or the requested circle changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultCircleId])

  const options = useMemo(() => pdfSectionOptions(workspace, scope), [workspace, scope])
  const subject = useMemo(() => pdfSubject(workspace, scope), [workspace, scope])
  const preparedBy = workspace.profile.name.trim() || "Saving 404 member"
  const preparedFor = subject.name
  const canGenerate = selected.length > 0 && busy === null
  const selectedSet = new Set(selected)
  const allSelected = selected.length === options.length

  function changeScope(value: string) {
    const next = scopeFromKey(value)
    setScope(next)
    setSelected(defaultPdfSections(next))
  }

  function toggleSection(id: PdfSectionId, checked: boolean) {
    setSelected((current) => {
      if (!checked) return current.filter((item) => item !== id)
      return current.includes(id) ? current : [...current, id]
    })
  }

  async function build() {
    return createBackupPdf({
      workspace,
      scope,
      sections: selected,
      preparedBy,
      preparedFor,
    })
  }

  async function download() {
    if (!canGenerate) return
    setBusy("download")
    try {
      const result = await build()
      downloadBlob(result.blob, result.fileName)
      toast.success("PDF backup downloaded", {
        description: `${result.pages} ${result.pages === 1 ? "page" : "pages"} for ${preparedFor}.`,
      })
      onOpenChange(false)
    } catch (error) {
      toast.error("Could not create the PDF", {
        description: error instanceof Error ? error.message : "Try again with fewer sections.",
      })
    } finally {
      setBusy(null)
    }
  }

  async function share() {
    if (!canGenerate) return
    setBusy("share")
    try {
      const result = await build()
      const file = new File([result.blob], result.fileName, { type: "application/pdf" })
      if (!navigator.canShare?.({ files: [file] })) {
        downloadBlob(result.blob, result.fileName)
        toast("PDF downloaded", { description: "This browser cannot share files directly." })
        onOpenChange(false)
        return
      }
      await navigator.share({
        files: [file],
        title: result.title,
        text: `Saving 404 statement for ${preparedFor}`,
      })
      onOpenChange(false)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      toast.error("Could not share the PDF", {
        description: error instanceof Error ? error.message : "Try downloading it instead.",
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-lg border-border/80 p-0 sm:max-w-[540px]">
        <DialogHeader className="border-b border-border/60 px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-[17px] tracking-[-0.02em]">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <FileDown className="size-4" />
            </span>
            Download PDF backup
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            Pick a person or group, choose the records to include, then download or share a clean
            statement with your name and a QR code.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-start gap-3 rounded-md border border-primary/20 bg-primary/[0.045] p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <QrCode className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{preparedFor}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                Prepared by {preparedBy} · {subject.kind}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-primary">
                {subject.qrLabel}
                {subject.joinCode ? ` · ${subject.joinCode}` : ""}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pdf-scope">Statement for</Label>
            <Select value={scopeKey(scope)} onValueChange={changeScope}>
              <SelectTrigger id="pdf-scope" className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="personal" textValue={`Personal · ${preparedBy}`}>
                  <span className="flex items-center gap-2">
                    <UserRound className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    Personal · {preparedBy}
                  </span>
                </SelectItem>
                {GROUP_SAVING_ENABLED
                  ? workspace.circles.map((circle) => (
                      <SelectItem key={circle.id} value={`circle:${circle.id}`} textValue={`Group · ${circle.name}`}>
                        <span className="flex items-center gap-2">
                          <UsersRound className="size-3.5 text-muted-foreground" aria-hidden="true" />
                          Group · {circle.name}
                        </span>
                      </SelectItem>
                    ))
                  : null}
              </SelectContent>
            </Select>
            {scope.kind === "circle" && !subject.joinCode ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                This circle has no join code yet. The QR opens Saving 404; share the circle to
                create a join link.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Include</p>
                <p className="text-xs text-muted-foreground">
                  {selected.length} of {options.length} sections
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() => setSelected(options.map((option) => option.id))}
                  disabled={allSelected}
                >
                  Select all
                </button>
                <span className="text-border" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  className="font-medium text-muted-foreground hover:text-foreground"
                  onClick={() => setSelected([])}
                  disabled={selected.length === 0}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {options.map((option) => {
                const checked = selectedSet.has(option.id)
                return (
                  <label
                    key={option.id}
                    htmlFor={`pdf-section-${option.id}`}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors",
                      checked
                        ? "border-primary/25 bg-primary/[0.035]"
                        : "border-border/70 hover:bg-accent/50",
                    )}
                  >
                    <Checkbox
                      id={`pdf-section-${option.id}`}
                      checked={checked}
                      onCheckedChange={(value) => toggleSection(option.id, value === true)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-tight">{option.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                    {checked ? <Check className="ml-auto mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /> : null}
                  </label>
                )
              })}
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <QrCode className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            The PDF is generated on this device. Nothing is uploaded.
          </p>
        </div>

        <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4 sm:gap-0">
          <Button
            type="button"
            variant="ghost"
            className="h-9"
            onClick={() => onOpenChange(false)}
            disabled={busy !== null}
          >
            Cancel
          </Button>
          {canShare ? (
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5"
              onClick={share}
              disabled={!canGenerate}
            >
              {busy === "share" ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />}
              Share
            </Button>
          ) : null}
          <Button type="button" className="h-9 gap-1.5" onClick={download} disabled={!canGenerate}>
            {busy === "download" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            {busy === "download" ? "Creating…" : "Download PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
