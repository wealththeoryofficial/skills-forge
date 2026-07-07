import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teams/[id]/members
 * Body: { email: string }
 * Captain adds a member by email. The user must already have a Skill Forge
 * account (v1 has no email-invite-to-signup flow — that's a v2 addition).
 *
 * DELETE /api/teams/[id]/members
 * Body: { userId: string }
 * Captain removes a member (sets status to 'removed', doesn't hard-delete —
 * keeps history for any competitions already entered).
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  const { id: teamId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { email } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: team, error: teamError } = await admin
    .from("teams")
    .select("id, captain_id")
    .eq("id", teamId)
    .single();

  if (teamError || !team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  if (team.captain_id !== user.id) {
    return NextResponse.json({ error: "Only the captain can manage the roster" }, { status: 403 });
  }

  const { data: targetUser, error: userError } = await admin
    .from("users")
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (userError) {
    return NextResponse.json({ error: "Failed to look up user" }, { status: 500 });
  }

  // No account yet — create a pending invite instead of failing outright.
  // It's auto-claimed into team_members when this email signs up (see /signup).
  if (!targetUser) {
    const { data: existingInvite } = await admin
      .from("team_invites")
      .select("id, status")
      .eq("team_id", teamId)
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();

    if (existingInvite?.status === "pending") {
      return NextResponse.json({ error: "An invite is already pending for that email" }, { status: 400 });
    }

    if (existingInvite) {
      await admin
        .from("team_invites")
        .update({ status: "pending", claimed_at: null })
        .eq("id", existingInvite.id);
    } else {
      await admin.from("team_invites").insert({
        team_id: teamId,
        email: email.trim().toLowerCase(),
        invited_by: user.id,
      });
    }

    return NextResponse.json({ success: true, invited: true });
  }

  const { data: existing } = await admin
    .from("team_members")
    .select("id, status")
    .eq("team_id", teamId)
    .eq("user_id", targetUser.id)
    .maybeSingle();

  if (existing) {
    if (existing.status === "active") {
      return NextResponse.json({ error: "This user is already on the team" }, { status: 400 });
    }
    // Re-activate a previously removed member
    await admin.from("team_members").update({ status: "active" }).eq("id", existing.id);
    return NextResponse.json({ success: true, reactivated: true });
  }

  const { error: insertError } = await admin.from("team_members").insert({
    team_id: teamId,
    user_id: targetUser.id,
    status: "active",
  });

  if (insertError) {
    return NextResponse.json({ error: "Failed to add member" }, { status: 500 });
  }

  return NextResponse.json({ success: true, reactivated: false });
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const { id: teamId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { userId } = await req.json();

  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: team, error: teamError } = await admin
    .from("teams")
    .select("id, captain_id")
    .eq("id", teamId)
    .single();

  if (teamError || !team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  if (team.captain_id !== user.id) {
    return NextResponse.json({ error: "Only the captain can manage the roster" }, { status: 403 });
  }

  if (userId === team.captain_id) {
    return NextResponse.json({ error: "The captain cannot remove themselves" }, { status: 400 });
  }

  const { error: updateError } = await admin
    .from("team_members")
    .update({ status: "removed" })
    .eq("team_id", teamId)
    .eq("user_id", userId);

  if (updateError) {
    return NextResponse.json({ error: "Failed to remove member" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
