import { createAdminClient } from "@/lib/supabase/server";

/**
 * Recomputes rank for every registration in a round, based on the sum of
 * their scores across all challenges in that round.
 *
 * Tiebreak: earlier total submission time wins (uses the LATEST submission
 * timestamp per registration — i.e. whoever finished all their challenges
 * first ranks higher among equal scores). This is a deliberate, disclosed
 * rule per the "no opaque scoring" requirement — document it in competition
 * rules_text.
 *
 * Called synchronously after an admin submits a score. For v1 scale (single
 * round, manual review) this is cheap enough to run on every score submit —
 * no queue needed.
 */
export async function recomputeLeaderboard(roundId: string): Promise<void> {
  const admin = createAdminClient();

  // Get every registration that has at least one submission in this round,
  // along with their scores and submission times.
  const { data: challenges } = await admin
    .from("challenges")
    .select("id")
    .eq("round_id", roundId);

  const challengeIds = (challenges || []).map((c) => c.id);
  if (challengeIds.length === 0) return;

  const { data: submissions } = await admin
    .from("submissions")
    .select("id, registration_id, submitted_at, scores(score)")
    .in("challenge_id", challengeIds);

  if (!submissions) return;

  // Aggregate by registration_id
  const byRegistration = new Map<
    string,
    { totalScore: number; latestSubmission: string }
  >();

  for (const sub of submissions) {
    const scoreEntry = Array.isArray(sub.scores) ? sub.scores[0] : sub.scores;
    const scoreValue = scoreEntry?.score ?? 0;

    const existing = byRegistration.get(sub.registration_id);
    if (!existing) {
      byRegistration.set(sub.registration_id, {
        totalScore: scoreValue,
        latestSubmission: sub.submitted_at,
      });
    } else {
      existing.totalScore += scoreValue;
      if (new Date(sub.submitted_at) > new Date(existing.latestSubmission)) {
        existing.latestSubmission = sub.submitted_at;
      }
    }
  }

  // Sort: highest score first, then earliest "latest submission" as tiebreak
  const ranked = Array.from(byRegistration.entries())
    .map(([registrationId, data]) => ({ registrationId, ...data }))
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return new Date(a.latestSubmission).getTime() - new Date(b.latestSubmission).getTime();
    });

  // Upsert leaderboard_entries with computed rank
  for (let i = 0; i < ranked.length; i++) {
    const entry = ranked[i];
    await admin.from("leaderboard_entries").upsert(
      {
        round_id: roundId,
        registration_id: entry.registrationId,
        total_score: entry.totalScore,
        rank: i + 1,
        tiebreak_submitted_at: entry.latestSubmission,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "round_id,registration_id" }
    );
  }
}
