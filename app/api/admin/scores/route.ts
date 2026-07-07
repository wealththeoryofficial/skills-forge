import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { recomputeLeaderboard } from "@/lib/leaderboard/recompute";
import { notifyUser } from "@/lib/notifications/create";

/**
 * POST /api/admin/scores
 * Body: { submissionId: string, score: number, rubricBreakdown?: object, notes?: string }
 *
 * Admin-only. Inserts/updates the score for a submission, then recomputes
 * the leaderboard for that submission's round, then logs the action.
 */
export async function POST(req: NextRequest) {
  const admin_user = await requireAdmin();
  if (!admin_user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { submissionId, score, rubricBreakdown, notes } = await req.json();

  if (!submissionId || typeof score !== "number") {
    return NextResponse.json(
      { error: "submissionId and numeric score are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: submission, error: subError } = await admin
    .from("submissions")
    .select("id, challenge_id, registration_id, challenges(round_id, max_score, title)")
    .eq("id", submissionId)
    .single();

  if (subError || !submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const challenge = Array.isArray(submission.challenges)
    ? submission.challenges[0]
    : submission.challenges;

  if (score < 0 || score > challenge.max_score) {
    return NextResponse.json(
      { error: `Score must be between 0 and ${challenge.max_score}` },
      { status: 400 }
    );
  }

  const { error: upsertError } = await admin.from("scores").upsert(
    {
      submission_id: submissionId,
      reviewed_by: admin_user.id,
      score,
      rubric_breakdown: rubricBreakdown ?? null,
      notes: notes ?? null,
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: "submission_id" }
  );

  if (upsertError) {
    return NextResponse.json({ error: "Failed to save score" }, { status: 500 });
  }

  await recomputeLeaderboard(challenge.round_id);

  const { data: registration } = await admin
    .from("registrations")
    .select("user_id, team_id, teams(captain_id)")
    .eq("id", submission.registration_id)
    .single();

  if (registration) {
    const team = Array.isArray(registration.teams) ? registration.teams[0] : registration.teams;
    const recipientId = registration.user_id ?? team?.captain_id;

    if (recipientId) {
      await notifyUser(
        recipientId,
        "score_posted",
        "Your submission was reviewed",
        `${challenge.title}: ${score} / ${challenge.max_score}`
      );
    }
  }

  await admin.from("admin_actions").insert({
    admin_id: admin_user.id,
    action_type: "score_submission",
    target_table: "submissions",
    target_id: submissionId,
    details: { score, rubricBreakdown, notes },
  });

  return NextResponse.json({ success: true });
}
