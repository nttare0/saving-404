import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { Plus, Search } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { NotificationsMenu } from "@/components/layout/notifications-menu"
import { SearchDialog } from "@/components/layout/search-dialog"
import { GoalDialog } from "@/components/dialogs/goal-dialog"
import { CircleDialog } from "@/components/dialogs/circle-dialog"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "@/store/workspace"
import { useAuth } from "@/components/auth/auth-provider"
import { useTheme } from "@/components/theme-provider"
import { allNav } from "@/components/layout/nav-config"
import { ProfileAvatar, profileAvatarSeed } from "@/components/common/profile-avatar"

export function Topbar() {
  const { workspace } = useWorkspace()
  const { user } = useAuth()
  const { resolvedTheme } = useTheme()
  const location = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const [addMoneyOpen, setAddMoneyOpen] = useState(false)
  const [circleOpen, setCircleOpen] = useState(false)
  const isGroupRoute = ["/group", "/circles", "/loans"].some(
    (path) => location.pathname === path || location.pathname.startsWith(`${path}/`),
  )

  const activeNav = allNav.find(
    (item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to) && item.to !== "/"),
  )

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="shrink-0 lg:hidden">
          <Logo />
        </div>

        <div className="hidden min-w-0 items-center text-sm lg:flex">
          <span className="truncate font-medium text-foreground">{activeNav?.label ?? "Page not found"}</span>
        </div>

        <div className="ml-1 flex flex-1 items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="group hidden h-9 w-[248px] items-center gap-2 rounded-lg border border-border/80 bg-card/70 px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:flex"
          >
            <Search className="size-3.5" />
            <span className="flex-1">Search…</span>
            <kbd className="rounded border border-border bg-muted/80 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-lg text-muted-foreground hover:text-foreground sm:hidden"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
          >
            <Search className="size-4" />
          </Button>

          <ThemeToggle />
          <div className="hidden sm:block">
            <NotificationsMenu />
          </div>

          {isGroupRoute ? (
            location.pathname.startsWith("/loans") || workspace.circles.length === 0 ? null : (
              <Button
                onClick={() => setCircleOpen(true)}
                className="ml-0.5 hidden h-9 rounded-lg px-3.5 shadow-[0_6px_18px_-12px_var(--primary)] lg:inline-flex"
                aria-label="Start a circle"
              >
                <Plus className="size-4" />
                New circle
              </Button>
            )
          ) : (
            <Button
              onClick={() => setAddMoneyOpen(true)}
              className="ml-0.5 hidden h-9 rounded-lg px-3.5 shadow-[0_6px_18px_-12px_var(--primary)] lg:inline-flex"
              aria-label="Save money"
            >
              <Plus className="size-4" />
              Save money
            </Button>
          )}

          <Link
            to="/settings"
            className="ml-1 rounded-full ring-1 ring-border/70 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            aria-label="Open your profile settings"
          >
            <ProfileAvatar
              seed={profileAvatarSeed(user?.id, workspace.profile.email, workspace.profile.name)}
              name={workspace.profile.name}
              size="md"
              className="size-8"
            />
          </Link>
        </div>
      </div>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <GoalDialog open={addMoneyOpen} onOpenChange={setAddMoneyOpen} />
      <CircleDialog open={circleOpen} onOpenChange={setCircleOpen} />
      <span className="sr-only" data-theme={resolvedTheme} />
    </header>
  )
}
