import { createClient } from "@/lib/supabase/server";

/**
 * Verifies the current session belongs to an admin user.
 * Returns the user if so, or null if not authenticated / not an admin.
 * Callers are responsible for redirecting/responding appropriately —
 * this function only checks, it doesn't throw or redirect itself, so
 * it works the same in both page components and route handlers.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return null;

  return user;
}
