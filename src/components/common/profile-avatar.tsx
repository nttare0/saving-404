import { useId } from "react"
import { cn } from "@/lib/utils"

const sizes = {
  xs: "size-6",
  sm: "size-7",
  md: "size-9",
  lg: "size-11",
  xl: "size-16",
}

function hashSeed(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * A stable seed for the generated profile picture. Prefer the account id so
 * the picture survives a name change; local-only workspaces fall back to the
 * profile email or name.
 */
export function profileAvatarSeed(userId?: string | null, email?: string | null, name?: string | null) {
  return userId?.trim() || email?.trim().toLowerCase() || name?.trim().toLowerCase() || "saving-404"
}

export function ProfileAvatar({
  seed,
  name,
  size = "md",
  className,
}: {
  seed: string
  name?: string
  size?: keyof typeof sizes
  className?: string
}) {
  const rawId = useId()
  const gradientId = `profile-avatar-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`
  const displayName = name?.trim() ?? ""
  const hash = hashSeed(seed)
  const hue = hash % 360
  const secondHue = (hue + 42 + ((hash >>> 7) % 96)) % 360
  const cells = Array.from({ length: 5 }, (_, y) =>
    Array.from({ length: 5 }, (_, x) => {
      const sourceX = x > 2 ? 4 - x : x
      const bit = (hash >>> ((sourceX * 5 + y) % 30)) & 1
      return Boolean(bit)
    }),
  )
  if (!cells.some((row) => row.some(Boolean))) cells[2][2] = true

  return (
    <span
      aria-hidden="true"
      title={displayName ? `${displayName}'s profile picture` : undefined}
      className={cn(
        "inline-flex shrink-0 overflow-hidden rounded-full ring-1 ring-inset ring-black/[0.08] dark:ring-white/[0.12]",
        sizes[size],
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-full" role="presentation">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`hsl(${hue} 68% 54%)`} />
            <stop offset="100%" stopColor={`hsl(${secondHue} 65% 34%)`} />
          </linearGradient>
        </defs>
        <rect width="40" height="40" fill={`url(#${gradientId})`} />
        <circle cx="31" cy="9" r="17" fill="rgba(255,255,255,0.12)" />
        {cells.map((row, y) =>
          row.map((filled, x) => {
            if (!filled) return null
            const dark = ((hash >>> (x + y + 11)) & 1) === 1
            return (
              <rect
                key={`${x}-${y}`}
                x={x * 8}
                y={y * 8}
                width="8"
                height="8"
                rx="1.6"
                fill={dark ? "rgba(9,9,11,0.20)" : "rgba(255,255,255,0.86)"}
              />
            )
          }),
        )}
        {displayName ? (
          <circle cx="20" cy="20" r="11.5" fill="rgba(9,9,11,0.30)" />
        ) : null}
        {displayName ? (
          <text
            x="20"
            y="23.5"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="rgba(255,255,255,0.94)"
            style={{ paintOrder: "stroke", stroke: "rgba(9,9,11,0.18)", strokeWidth: 1 }}
          >
            {displayName
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? "")
              .join("")}
          </text>
        ) : null}
      </svg>
    </span>
  )
}
