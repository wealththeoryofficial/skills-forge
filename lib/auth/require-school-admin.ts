import { createClient } from "@/lib/supabase/server";

/**
 * Verifies the current session belongs to a school_admin, and returns both
 * the user and their school_id. Returns null if not authenticated, not a
 * school_admin, or somehow has no school assigned.
 */
export async function requireSchoolAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("role, school_id")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "school_admin" || !profile.school_id) return null;

  return { user, schoolId: profile.school_id };
}
