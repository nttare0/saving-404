import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { allNav } from "@/components/layout/nav-config"

export function RouteEffects() {
  const { pathname } = useLocation()

  useEffect(() => {
    const nav = allNav.find(
      (item) => (item.end ? pathname === item.to : pathname.startsWith(item.to) && item.to !== "/"),
    )
    document.title =
      nav?.to === "/"
        ? "Saving 404 — Personal savings and budget"
        : nav
          ? `${nav.label} · Saving 404`
          : "Page not found · Saving 404"
  }, [pathname])

  return null
}
