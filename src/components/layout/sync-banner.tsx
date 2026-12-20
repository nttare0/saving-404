import { CloudOff, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "@/store/workspace"

export function SyncBanner() {
  const { cloud, retryCloudSync } = useWorkspace()
  if (cloud.status !== "error") return null

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-3.5 py-3 text-sm text-amber-800 dark:text-amber-200"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <CloudOff className="mt-0.5 size-4 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">Cloud sync needs attention</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">
            {cloud.error ?? "Changes are being kept on this device."}
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 border-amber-500/30 bg-transparent text-amber-800 hover:bg-amber-500/10 hover:text-amber-900 dark:text-amber-200 dark:hover:text-amber-100"
        onClick={retryCloudSync}
      >
        <RotateCcw className="size-3.5" />
        Retry
      </Button>
    </div>
  )
}
