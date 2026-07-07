import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/submissions
 * Body: { challengeId: string, contentText: string }
 *
 * Submits (or re-submits, before the round locks) an answer for a challenge.
 * Caller must own a confirmed registration for the competition this challenge
 * belongs to (individual owner, or captain of the team).
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { challengeId, contentText } = await req.json();

  if (!challengeId || !contentText || !contentText.trim()) {
    return NextResponse.json(
      { error: "challengeId and non-empty contentText are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: challenge, error: challengeError } = await admin
    .from("challenges")
    .select("id, round_id, rounds(id, status, ends_at, competition_id)")
    .eq("id", challengeId)
    .single();

  if (challengeError || !challenge) {
    return NextResponse.json({ error: "Challenge not found" }, { status: 404 });
  }

  const round = Array.isArray(challenge.rounds) ? challenge.rounds[0] : challenge.rounds;

  if (!round) {
    return NextResponse.json({ error: "Round not found" }, { status: 404 });
  }

  if (round.status === "locked" || round.status === "scored" || round.status === "finalized") {
    return NextResponse.json(
      { error: "This round is locked — submissions are no longer accepted" },
      { status: 400 }
    );
  }

  // Find the caller's registration for this competition — either their own
  // individual registration, or one belonging to a team they captain.
  const { data: ownReg } = await admin
    .from("registrations")
    .select("id, status")
    .eq("competition_id", round.competition_id)
    .eq("user_id", user.id)
    .maybeSingle();

  let registration = ownReg;

  if (!registration) {
    const { data: captainedTeam } = await admin
      .from("teams")
      .select("id")
      .eq("captain_id", user.id)
      .maybeSingle();

    if (captainedTeam) {
      const { data: teamReg } = await admin
        .from("registrations")
        .select("id, status")
        .eq("competition_id", round.competition_id)
        .eq("team_id", captainedTeam.id)
        .maybeSingle();

      registration = teamReg;
    }
  }

  if (!registration) {
    return NextResponse.json(
      { error: "You don't have a registration for this competition" },
      { status: 403 }
    );
  }

  if (registration.status !== "confirmed") {
    return NextResponse.json(
      { error: "Your registration isn't confirmed yet — payment may still be pending" },
      { status: 403 }
    );
  }

  const isLate = new Date() > new Date(round.ends_at);

  // Upsert — allows re-submission before lock, per the challenge/registration pair
  const { error: upsertError } = await admin.from("submissions").upsert(
    {
      challenge_id: challengeId,
      registration_id: registration.id,
      content_text: contentText,
      submitted_at: new Date().toISOString(),
      is_late: isLate,
    },
    { onConflict: "challenge_id,registration_id" }
  );

  if (upsertError) {
    return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
  }

  return NextResponse.json({ success: true, isLate });
}
