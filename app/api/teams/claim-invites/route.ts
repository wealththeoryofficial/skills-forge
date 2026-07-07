import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/teams/claim-invites
 *
 * Called once right after signup. Finds any pending team_invites matching
 * the caller's email, adds them as active team_members, and marks the
 * invites claimed. Uses the service-role client because the caller isn't
 * the team's captain, so RLS wouldn't otherwise allow the team_members insert.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: invites } = await admin
    .from("team_invites")
    .select("id, team_id")
    .eq("email", user.email.toLowerCase())
    .eq("status", "pending");

  if (!invites || invites.length === 0) {
    return NextResponse.json({ claimed: 0 });
  }

  let claimed = 0;

  for (const invite of invites) {
    const { error: memberError } = await admin.from("team_members").upsert(
      { team_id: invite.team_id, user_id: user.id, status: "active" },
      { onConflict: "team_id,user_id" }
    );

    if (!memberError) {
      await admin
        .from("team_invites")
        .update({ status: "claimed", claimed_at: new Date().toISOString() })
        .eq("id", invite.id);
      claimed++;
    }
  }

  return NextResponse.json({ claimed });
}
