import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { PiggyBank, Receipt, Search, Target, Wallet } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { allNav } from "@/components/layout/nav-config"
import { useWorkspace } from "@/store/workspace"
import { formatDate, formatMoney } from "@/lib/format"
import { categoryIcons } from "@/lib/category-icons"

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (!open) {
      setQuery("")
      setActive(0)
    }
  }, [open])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open, onOpenChange])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    const typed = term.length > 0
    const pages = allNav
      .filter((item) => !term || item.label.toLowerCase().includes(term) || item.description.toLowerCase().includes(term))
      .map((item) => ({
        id: item.to,
        label: item.label,
        detail: item.description,
        to: item.to,
        icon: item.icon,
        kind: "page" as const,
      }))
    const goals = workspace.goals
      .filter((goal) => !term || goal.name.toLowerCase().includes(term))
      .map((goal) => ({
        id: goal.id,
        label: goal.name,
        detail: `${Math.round((goal.saved / Math.max(1, goal.target)) * 100)}% funded · ${formatMoney(Math.max(0, goal.target - goal.saved))} to go`,
        to: "/vault",
        icon: Target,
        kind: "goal" as const,
      }))
    const categories = typed
      ? workspace.budget.categories
          .filter((category) => category.name.toLowerCase().includes(term))
          .map((category) => ({
            id: category.id,
            label: category.name,
            detail: `Budget · ${formatMoney(category.spent)} of ${formatMoney(category.cap)}`,
            to: "/budget",
            icon: categoryIcons[category.icon] ?? Wallet,
            kind: "category" as const,
          }))
      : []
    const deposits = typed
      ? workspace.vaultLog
          .slice(0, 10)
          .map((entry) => {
            const goal = workspace.goals.find((item) => item.id === entry.goalId)
            return {
              id: entry.id,
              label: goal?.name ?? "Personal savings",
              detail: `${entry.source === "withdrawal" ? "Withdrawal" : "Deposit"} · ${formatMoney(entry.amount)} · ${formatDate(entry.date)}`,
              to: "/savings",
              icon: PiggyBank,
              kind: "deposit" as const,
            }
          })
          .filter((entry) => entry.label.toLowerCase().includes(term) || entry.detail.toLowerCase().includes(term))
      : []
    const expenses = typed
      ? workspace.expenses
          .slice(0, 10)
          .map((expense) => {
            const category = workspace.budget.categories.find((item) => item.id === expense.categoryId)
            return {
              id: expense.id,
              label: expense.note || category?.name || "Expense",
              detail: `Expense · ${formatMoney(expense.amount)} · ${formatDate(expense.date)}`,
              to: "/budget",
              icon: Receipt,
              kind: "expense" as const,
            }
          })
          .filter((expense) => expense.label.toLowerCase().includes(term))
      : []
    const settings = typed
      ? [
          { label: "Profile", detail: "Name, email and phone" },
          { label: "Appearance", detail: "Light, dark, or system theme" },
          { label: "Notifications", detail: "Alerts and reminders" },
          { label: "Data", detail: "Export, import, or reset" },
        ]
          .filter((section) => section.label.toLowerCase().includes(term))
          .map((section) => ({
            id: section.label,
            label: section.label,
            detail: `Settings · ${section.detail}`,
            to: "/settings",
            icon: Search,
            kind: "settings" as const,
          }))
      : []
    return [...pages, ...goals, ...categories, ...deposits, ...expenses, ...settings]
  }, [query, workspace])

  function select(to: string) {
    navigate(to)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[16%] max-w-[520px] translate-y-0 gap-0 overflow-hidden rounded-2xl border-border/80 p-0">
        <DialogTitle className="sr-only">Search Saving 404</DialogTitle>
        <DialogDescription className="sr-only">
          Jump to a page, goal, category, or record.
        </DialogDescription>
        <div className="flex items-center gap-2.5 border-b border-border/70 px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault()
                setActive((index) => Math.min(results.length - 1, index + 1))
              }
              if (event.key === "ArrowUp") {
                event.preventDefault()
                setActive((index) => Math.max(0, index - 1))
              }
              if (event.key === "Enter" && results[active]) {
                event.preventDefault()
                select(results[active].to)
              }
            }}
            placeholder="Search pages, goals, and records…"
            aria-label="Search"
            className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            autoFocus
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-xs text-muted-foreground sm:block">
            esc
          </kbd>
        </div>
        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length ? (
            <>
              <p className="px-2.5 pb-1.5 pt-1 text-xs font-medium text-muted-foreground">
                {query ? "Results" : "Jump to"}
              </p>
              {results.map((result, index) => (
                <button
                  key={`${result.kind}-${result.id}`}
                  type="button"
                  onClick={() => select(result.to)}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors",
                    active === index ? "bg-muted/80" : "hover:bg-muted/50",
                  )}
                >
                  <span className="flex size-8 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground">
                    <result.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{result.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{result.detail}</span>
                  </span>
                </button>
              ))}
            </>
          ) : (
            <div className="px-3 py-10 text-center">
              <p className="text-sm font-medium">No results for “{query}”</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Try a goal, a category, or a page like Budget.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
