import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  const label = dark ? "Switch to light theme" : "Switch to dark theme"

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className={cn(
        "relative size-9 rounded-md text-muted-foreground hover:text-foreground",
        className,
      )}
      aria-label={label}
      title={label}
    >
      <Sun
        aria-hidden="true"
        className={cn(
          "size-4 transition-transform duration-300",
          dark ? "rotate-90 scale-0" : "rotate-0 scale-100",
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          "absolute size-4 transition-transform duration-300",
          dark ? "rotate-0 scale-100" : "-rotate-90 scale-0",
        )}
      />
    </Button>
  )
}
