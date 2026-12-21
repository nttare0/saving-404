import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  Bell,
  CloudOff,
  Database,
  Download,
  FileDown,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react"
import { PageHeader } from "@/components/common/page-header"
import { BackupPdfDialog } from "@/components/dialogs/backup-pdf-dialog"
import { Panel } from "@/components/common/panel"
import { ProfileAvatar, profileAvatarSeed } from "@/components/common/profile-avatar"
import { StatusBadge } from "@/components/common/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useTheme } from "@/components/theme-provider"
import { useWorkspace } from "@/store/workspace"
import { useAuth } from "@/components/auth/auth-provider"
import { GROUP_SAVING_ENABLED } from "@/lib/features"
import {
  loadNotificationPrefs,
  notificationOptions,
  saveNotificationPrefs,
  type NotificationPrefs,
} from "@/lib/notification-prefs"
import { cn } from "@/lib/utils"

const themeOptions = [
  { value: "light" as const, label: "Light", icon: Sun },
  { value: "dark" as const, label: "Dark", icon: Moon },
  { value: "system" as const, label: "System", icon: Monitor },
]

const settingsSections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "account", label: "Account", icon: ShieldCheck },
  { id: "data", label: "Data", icon: Database },
] as const

export function SettingsPage() {
  const { workspace, cloud, retryCloudSync, updateProfile, resetWorkspace, importWorkspace } = useWorkspace()
  const { configured, user, signOut } = useAuth()
  const avatarSeed = profileAvatarSeed(user?.id, user?.email, workspace.profile.name)
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [name, setName] = useState(workspace.profile.name)
  const [email, setEmail] = useState(workspace.profile.email)
  const [phone, setPhone] = useState(workspace.profile.phone)
  const [confirmReset, setConfirmReset] = useState(false)
  const [notifications, setNotifications] = useState<NotificationPrefs>(loadNotificationPrefs)
  const [importing, setImporting] = useState(false)
  const [pdfOpen, setPdfOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [activeSection, setActiveSection] = useState("profile")
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setName(workspace.profile.name)
    setEmail(workspace.profile.email)
    setPhone(workspace.profile.phone)
  }, [workspace.profile])

  useEffect(() => {
    const sections = settingsSections
      .map((section) => document.getElementById(section.id))
      .filter((section): section is HTMLElement => Boolean(section))
    if (sections.length === 0) return

    function updateActiveSection() {
      let current = sections[0].id
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= 132) current = section.id
      }
      setActiveSection(current)
    }

    updateActiveSection()
    window.addEventListener("scroll", updateActiveSection, { passive: true })
    window.addEventListener("resize", updateActiveSection)
    return () => {
      window.removeEventListener("scroll", updateActiveSection)
      window.removeEventListener("resize", updateActiveSection)
    }
  }, [])

  const nameInvalid = name.trim().length < 2
  const dirty =
    name !== workspace.profile.name || email !== workspace.profile.email || phone !== workspace.profile.phone

  function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    if (nameInvalid) return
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

  function clearWorkspace() {
    resetWorkspace()
    setConfirmReset(false)
    toast.success("All data cleared", { description: "Your workspace now starts empty." })
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      const result = await signOut()
      if (result.error) toast.error("Could not sign out", { description: result.error })
    } finally {
      setSigningOut(false)
    }
  }

  const syncMeta = {
    loading: { label: "Loading", tone: "neutral" as const },
    saving: { label: "Saving…", tone: "accent" as const },
    synced: { label: "Synced", tone: "positive" as const },
    error: { label: "Needs attention", tone: "danger" as const },
    local: { label: "This device", tone: "neutral" as const },
  }[cloud.status]

  function toggleNotification(id: (typeof notificationOptions)[number]["id"], checked: boolean) {
    const next = { ...notifications, [id]: checked }
    setNotifications(next)
    saveNotificationPrefs(next)
    toast.success(checked ? "Reminder on" : "Reminder off")
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your profile, how Saving 404 looks, and the data behind your workspace."
      />

      <div className="grid gap-5 lg:grid-cols-[172px_minmax(0,1fr)] xl:grid-cols-[192px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <nav
            aria-label="Settings sections"
            className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1.5 lg:flex-col"
          >
            {settingsSections.map((section) => {
              const active = activeSection === section.id
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={() => setActiveSection(section.id)}
                  aria-current={active ? "location" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 lg:w-full",
                    active
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <section.icon
                    className={cn("size-4", active ? "text-primary" : "text-muted-foreground")}
                    aria-hidden="true"
                  />
                  {section.label}
                </a>
              )
            })}
          </nav>
        </aside>

        <div className="min-w-0 space-y-4">
          <div id="profile" className="scroll-mt-24">
            <Panel
              title="Profile"
              description="Your name and contact details. This stays private to your workspace."
              action={
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {user ? "Private to your account" : "Stored on this device"}
                </span>
              }
            >
              <div className="mb-4 flex items-center gap-3 rounded-md border border-border/60 bg-muted/25 p-3.5">
                <ProfileAvatar
                  seed={avatarSeed}
                  name={name || workspace.profile.name}
                  size="lg"
                  className="size-12"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{name.trim() || "Your profile"}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {workspace.profile.role}
                    {user?.email ? ` · ${user.email}` : ""}
                  </p>
                </div>
              </div>

              <form onSubmit={saveProfile} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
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
                  <Label htmlFor="profile-email">Contact email</Label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={email}
                    placeholder={user?.email ?? "you@example.com"}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-10"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Used on this workspace and in exports. Your sign-in email stays with your account.
                  </p>
                </div>

                <div className="flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <p
                    className={cn(
                      "flex items-center gap-1.5 text-xs",
                      nameInvalid
                        ? "font-medium text-destructive"
                        : dirty
                          ? "font-medium text-amber-700 dark:text-amber-300"
                          : "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        nameInvalid
                          ? "bg-destructive"
                          : dirty
                            ? "bg-amber-500"
                            : "bg-emerald-500",
                      )}
                    />
                    {nameInvalid
                      ? "Enter at least 2 characters for your name"
                      : dirty
                        ? "Unsaved changes"
                        : "Profile is up to date"}
                  </p>
                  <Button type="submit" className="h-10 w-full rounded-lg sm:w-auto" disabled={!dirty || nameInvalid}>
                    Save changes
                  </Button>
                </div>
              </form>
            </Panel>
          </div>

          <div id="appearance" className="scroll-mt-24">
            <Panel
              title="Appearance"
              description="Choose a look for this browser. The change applies right away."
            >
              <div
                className="grid grid-cols-3 gap-1 rounded-lg border border-border/70 bg-muted/40 p-1"
                role="group"
                aria-label="Theme"
              >
                {themeOptions.map((option) => {
                  const selected = theme === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        "inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        selected
                          ? "bg-primary/[0.08] text-foreground ring-1 ring-primary/30"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      <option.icon
                        className={cn("size-4", selected && "text-primary")}
                        aria-hidden="true"
                      />
                      {option.label}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">
                {theme === "system"
                  ? `Following your device — currently ${resolvedTheme}.`
                  : `Always ${theme}. Applies to this browser.`}
              </p>
            </Panel>
          </div>

          <div id="notifications" className="scroll-mt-24">
            <Panel
              title="Notifications"
              description="Shown in the bell menu. Nothing is sent by email or push."
            >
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
            </Panel>
          </div>

          <div id="account" className="scroll-mt-24">
            <Panel
              title="Account"
              description={
                configured && user
                  ? "Your workspace follows this account across devices."
                  : "Your workspace lives in this browser."
              }
            >
              {configured && user ? (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 rounded-md border border-border/60 bg-muted/20 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{user.email}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Email and password</p>
                    </div>
                    <StatusBadge tone={syncMeta.tone}>{syncMeta.label}</StatusBadge>
                  </div>

                  {cloud.status === "error" ? (
                    <div className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                      <div className="flex items-start gap-2">
                        <CloudOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <p className="leading-relaxed">{cloud.error ?? "Cloud sync failed."}</p>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 gap-1.5 border-destructive/30 bg-transparent text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={retryCloudSync}
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            Retry sync
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {cloud.status === "loading"
                        ? "Checking your cloud copy…"
                        : cloud.status === "local"
                          ? "Changes are saved on this device only."
                          : cloud.status === "saving"
                            ? "Saving your latest changes to Supabase…"
                            : cloud.lastSavedAt
                              ? `Last cloud save ${new Date(cloud.lastSavedAt).toLocaleString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}.`
                              : "Your workspace is saved in Supabase and cached on this device."}
                    </p>
                  )}

                  <div className="flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Signing out leaves your cloud workspace intact.
                    </p>
                    <Button
                      variant="outline"
                      className="h-9 w-full shrink-0 gap-1.5 sm:w-auto"
                      onClick={handleSignOut}
                      disabled={signingOut || !user}
                    >
                      {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
                      Sign out
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 rounded-md border border-border/60 bg-muted/20 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">Local workspace</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">No cloud account connected.</p>
                    </div>
                    <StatusBadge tone="neutral">This device</StatusBadge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your data stays in this browser. Export a backup before clearing site data.
                  </p>
                </div>
              )}
            </Panel>
          </div>

          <div id="data" className="scroll-mt-24">
            <Panel
              title="Data"
              description="Back up your workspace, restore a backup, or start fresh."
            >
              <div className="space-y-3">
                <div className="flex flex-col gap-3 rounded-md border border-primary/20 bg-primary/[0.035] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <FileDown className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-medium">PDF backup</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        Choose goals, spending, loans or a group. Includes your name and a QR code
                        for easy sharing.
                      </p>
                    </div>
                  </div>
                  <Button className="h-9 shrink-0 gap-1.5" onClick={() => setPdfOpen(true)}>
                    <FileDown className="size-4" aria-hidden="true" />
                    Download PDF
                  </Button>
                </div>

                <div className="rounded-md border border-border/60 bg-muted/20 px-3.5 py-3.5">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Saved records</p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                    {[
                      { label: "Goals", value: workspace.goals.length },
                      { label: "Categories", value: workspace.budget.categories.length },
                      { label: "Savings entries", value: workspace.vaultLog.length },
                      { label: "Expenses", value: workspace.expenses.length },
                    ].map((item) => (
                      <div key={item.label}>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{item.label}</dt>
                        <dd className="num mt-0.5 text-sm font-medium">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {GROUP_SAVING_ENABLED ? (
                    <p className="num mt-3 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
                      {workspace.circles.length} circles · {workspace.members.length} members ·{" "}
                      {workspace.loans.filter((loan) => Boolean(loan.circleId)).length} group loans
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    className="h-10 w-full justify-start gap-2 rounded-lg"
                    onClick={exportData}
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Export JSON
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
                    <Upload className="size-4" aria-hidden="true" />
                    {importing ? "Importing…" : "Import JSON"}
                  </Button>
                </div>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {configured && user
                    ? "Your workspace is stored in Supabase and cached in this browser. Clearing site data keeps the cloud copy."
                    : "Data is stored in this browser. Clearing site data resets it."}
                </p>

                <div className="border-t border-border/60 pt-4">
                  {confirmReset ? (
                    <div className="rounded-lg border border-destructive/25 bg-destructive/[0.04] p-3.5">
                      <p className="text-sm font-medium text-destructive">Clear all data?</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Every goal, entry, budget, and profile detail will be removed. This cannot be undone.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          className="h-9 gap-1.5"
                          onClick={clearWorkspace}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Clear everything
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-9"
                          onClick={() => setConfirmReset(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-medium">Clear workspace</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          Start over with an empty workspace.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 w-full shrink-0 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
                        onClick={() => setConfirmReset(true)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Clear all data
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>

      <BackupPdfDialog open={pdfOpen} onOpenChange={setPdfOpen} />
    </div>
  )
}
