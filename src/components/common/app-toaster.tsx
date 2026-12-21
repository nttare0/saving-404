import { Toaster } from "sonner"
import { useTheme } from "@/components/theme-provider"

export function AppToaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      offset={20}
      mobileOffset={{ bottom: 100, left: 16, right: 16 }}
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            "rounded-md border border-border bg-popover text-popover-foreground shadow-lift text-sm",
          description: "text-muted-foreground text-[13px]",
          actionButton: "bg-primary-solid text-primary-solid-foreground",
          closeButton: "border-border bg-popover text-muted-foreground hover:text-foreground",
        },
      }}
    />
  )
}
