import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/teams
 * Body: { name: string }
 * Creates a team with the caller as captain.
 *
 * GET /api/teams
 * Returns the team the caller captains, or is a member of (if any).
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { name } = await req.json();

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    return NextResponse.json({ error: "Team name must be at least 2 characters" }, { status: 400 });
  }

  const { data: team, error } = await supabase
    .from("teams")
    .insert({ name: name.trim(), captain_id: user.id })
    .select()
    .single();

  if (error || !team) {
    return NextResponse.json({ error: "Failed to create team" }, { status: 500 });
  }

  // Captain is automatically an active member of their own team.
  await supabase.from("team_members").insert({
    team_id: team.id,
    user_id: user.id,
    status: "active",
  });

  return NextResponse.json({ team });
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Team the user captains
  const { data: captainedTeam } = await supabase
    .from("teams")
    .select("*, team_members(id, user_id, status, users(display_name, email))")
    .eq("captain_id", user.id)
    .maybeSingle();

  if (captainedTeam) {
    return NextResponse.json({ team: captainedTeam, role: "captain" });
  }

  // Otherwise, a team the user is a member of
  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id, teams(*, team_members(id, user_id, status, users(display_name, email)))")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (membership?.teams) {
    return NextResponse.json({ team: membership.teams, role: "member" });
  }

  return NextResponse.json({ team: null, role: null });
}
