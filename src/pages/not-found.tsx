import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="flex min-h-[48vh] flex-col items-start justify-center rounded-2xl border border-border/70 bg-card px-6 py-14 sm:px-10">
      <p className="num text-xs font-medium text-muted-foreground">404</p>
      <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em]">Page not found</h1>
      <p className="mt-2 max-w-[400px] text-sm leading-relaxed text-muted-foreground">
        That address does not match any page in Saving 404. Check the link, or go back home.
      </p>
      <Button asChild variant="outline" className="mt-5 h-10 gap-1.5 rounded-lg">
        <Link to="/">
          <ArrowLeft className="size-4" /> Back to home
        </Link>
      </Button>
    </div>
  )
}
