import { createClient } from "@/lib/supabase/server";

/**
 * Verifies the current session belongs to a sponsor rep, and returns both
 * the user and their sponsor_id. Mirrors requireSchoolAdmin exactly.
 */
export async function requireSponsor() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("role, sponsor_id")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "sponsor" || !profile.sponsor_id) return null;

  return { user, sponsorId: profile.sponsor_id };
}
