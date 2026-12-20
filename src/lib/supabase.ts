import { createClient } from "@supabase/supabase-js"

const env = (import.meta.env ??
  (typeof process !== "undefined" ? process.env : {})) as Record<string, string | undefined>
const url = env.VITE_SUPABASE_URL?.trim()
const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The publishable/anon key is safe to ship. Access to workspace rows is
 * restricted by row-level security to the signed-in user.
 */
export const supabase = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
