import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Check, Download, Monitor, Moon, RotateCcw, ShieldCheck, Sun, Upload } from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { MemberAvatar } from "@/components/common/member-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useTheme } from "@/components/theme-provider"
import { useWorkspace } from "@/store/workspace"
import { GROUP_SAVING_ENABLED } from "@/lib/features"
import {
  loadNotificationPrefs,
  notificationOptions,
  saveNotificationPrefs,
  type NotificationPrefs,
} from "@/lib/notification-prefs"
import { cn } from "@/lib/utils"

const themeOptions = [
  {
    value: "light" as const,
    label: "Light",
    icon: Sun,
    preview: "bg-white border-zinc-200",
    bar: "bg-zinc-200",
    accent: "bg-violet-500",
  },
  {
    value: "dark" as const,
    label: "Dark",
    icon: Moon,
    preview: "bg-zinc-950 border-zinc-800",
    bar: "bg-zinc-800",
    accent: "bg-violet-400",
  },
  {
    value: "system" as const,
    label: "System",
    icon: Monitor,
    preview:
      "bg-[linear-gradient(115deg,#ffffff_0%,#ffffff_49%,#18181b_50%,#18181b_100%)] border-zinc-300 dark:border-zinc-700",
    bar: "bg-zinc-300 dark:bg-zinc-700",
    accent: "bg-violet-500",
  },
]

export function SettingsPage() {
  const { workspace, updateProfile, resetWorkspace, importWorkspace } = useWorkspace()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [name, setName] = useState(workspace.profile.name)
  const [email, setEmail] = useState(workspace.profile.email)
  const [phone, setPhone] = useState(workspace.profile.phone)
  const [confirmReset, setConfirmReset] = useState(false)
  const [notifications, setNotifications] = useState<NotificationPrefs>(loadNotificationPrefs)
  const [importing, setImporting] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setName(workspace.profile.name)
    setEmail(workspace.profile.email)
    setPhone(workspace.profile.phone)
  }, [workspace.profile])

  const dirty =
    name !== workspace.profile.name || email !== workspace.profile.email || phone !== workspace.profile.phone

  function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    updateProfile({ name: name.trim(), email: email.trim(), phone: phone.trim() })
    toast.success("Profile saved")
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "saving-404-workspace.json"
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success("Workspace exported", { description: "A JSON copy was downloaded." })
  }

  async function importData(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setImporting(true)
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!importWorkspace(parsed)) {
        toast.error("Could not import that file", {
          description: "Choose a JSON backup exported from Saving 404.",
        })
        return
      }
      toast.success("Workspace imported", { description: "Your backup is now loaded." })
    } catch {
      toast.error("Could not read that file", { description: "The file is not valid JSON." })
    } finally {
      setImporting(false)
    }
  }

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    resetWorkspace()
    setConfirmReset(false)
    toast.success("All data cleared", { description: "This browser now starts empty." })
  }

  function toggleNotification(id: (typeof notificationOptions)[number]["id"], checked: boolean) {
    const next = { ...notifications, [id]: checked }
    setNotifications(next)
    saveNotificationPrefs(next)
    toast.success(checked ? "Reminder on" : "Reminder off")
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Profile, appearance, notifications, and local data." />

      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-4">
          <Panel
            title="Profile"
            description="Your name and contact details."
            action={
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5" />
                Stored locally
              </span>
            }
          >
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="flex items-center gap-3">
                <MemberAvatar name={name || workspace.profile.name} tone="violet" size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{name || "Your name"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {workspace.profile.role} · {workspace.goals.length} goals
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-name">Full name</Label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-phone">Phone</Label>
                  <Input
                    id="profile-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-10"
                />
              </div>

              <div className="flex justify-end border-t border-border/60 pt-3">
                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg sm:w-auto"
                  disabled={!dirty || name.trim().length < 2}
                >
                  Save profile
                </Button>
              </div>
            </form>
          </Panel>

          <Panel title="Appearance">
            <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Theme">
              {themeOptions.map((option) => {
                const selected = theme === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      "rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                      selected ? "border-primary/35 bg-primary/[0.04]" : "border-border/70 hover:border-border",
                    )}
                  >
                    <span className={cn("block h-[58px] overflow-hidden rounded-lg border p-2", option.preview)}>
                      <span className="flex items-center gap-1">
                        <span className={cn("h-1.5 w-8 rounded-full", option.bar)} />
                        <span className={cn("ml-auto h-1.5 w-1.5 rounded-full", option.accent)} />
                      </span>
                      <span className={cn("mt-2 block h-1.5 w-12 rounded-full", option.bar)} />
                      <span className={cn("mt-1.5 block h-3 w-full rounded", option.bar, "opacity-60")} />
                    </span>
                    <span className="mt-2.5 flex items-center gap-1.5">
                      <option.icon className="size-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{option.label}</span>
                      {selected ? <Check className="ml-auto size-4 text-primary" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {theme === "system" ? `Following your device (${resolvedTheme}).` : "Applies to this browser."}
            </p>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Notifications">
            <div className="divide-y divide-border/60">
              {notificationOptions.map((option) => (
                <div key={option.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Label htmlFor={`notify-${option.id}`} className="text-sm font-medium">
                      {option.label}
                    </Label>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{option.description}</p>
                  </div>
                  <Switch
                    id={`notify-${option.id}`}
                    checked={notifications[option.id]}
                    onCheckedChange={(checked) => toggleNotification(option.id, checked)}
                    aria-label={option.label}
                  />
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
              Alerts appear in the bell menu. This app does not send email or push notifications.
            </p>
          </Panel>

          <Panel title="Data" description="Export, restore a backup, or clear local data.">
            <div className="space-y-3">
              <div className="rounded-lg bg-muted/40 px-3.5 py-3">
                <p className="text-xs font-medium">Saved records</p>
                <p className="num mt-1 text-xs text-muted-foreground">
                  {workspace.goals.length} goals · {workspace.budget.categories.length} categories ·{" "}
                  {workspace.vaultLog.length} savings entries · {workspace.expenses.length} expenses
                </p>
                {GROUP_SAVING_ENABLED ? (
                  <p className="num mt-1 text-xs text-muted-foreground">
                    {workspace.circles.length} circles · {workspace.members.length} members ·{" "}
                    {workspace.loans.filter((loan) => Boolean(loan.circleId)).length} group loans
                  </p>
                ) : null}
              </div>

              <Button variant="outline" className="h-10 w-full justify-start gap-2 rounded-lg" onClick={exportData}>
                <Download className="size-4" />
                Export as JSON
              </Button>

              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={importData}
                tabIndex={-1}
                aria-hidden="true"
              />
              <Button
                variant="outline"
                className="h-10 w-full justify-start gap-2 rounded-lg"
                onClick={() => importRef.current?.click()}
                disabled={importing}
              >
                <Upload className="size-4" />
                {importing ? "Importing…" : "Import JSON"}
              </Button>

              <Button
                variant="ghost"
                onClick={handleReset}
                className={cn(
                  "h-10 w-full justify-start gap-2 rounded-lg",
                  confirmReset
                    ? "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
                    : "text-muted-foreground",
                )}
              >
                <RotateCcw className="size-4" />
                {confirmReset ? "Confirm clear" : "Clear all data"}
              </Button>

              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                Data is stored in this browser. Clearing site data resets it.
              </p>
            </div>
          </Panel>

          <p className="px-1 text-xs text-muted-foreground">Saving 404 · v0.6 · Kigali, Rwanda</p>
        </div>
      </div>
    </div>
  )
}
