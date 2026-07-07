import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const admin_user = await requireAdmin();
  if (!admin_user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const {
    competitionId,
    roundNumber,
    title,
    startsAt,
    endsAt,
    isElimination,
    challengeTitle,
    challengePrompt,
    challengeMaxScore,
  } = body;

  if (!competitionId || !roundNumber || !title || !startsAt || !endsAt) {
    return NextResponse.json(
      { error: "competitionId, roundNumber, title, startsAt, and endsAt are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: round, error: roundError } = await admin
    .from("rounds")
    .insert({
      competition_id: competitionId,
      round_number: roundNumber,
      title,
      starts_at: startsAt,
      ends_at: endsAt,
      status: "scheduled",
      is_elimination: isElimination ?? false,
    })
    .select()
    .single();

  if (roundError || !round) {
    return NextResponse.json(
      { error: roundError?.message || "Failed to create round" },
      { status: 500 }
    );
  }

  if (challengeTitle && challengePrompt) {
    await admin.from("challenges").insert({
      round_id: round.id,
      title: challengeTitle,
      prompt_text: challengePrompt,
      max_score: challengeMaxScore ?? 100,
      sort_order: 1,
    });
  }

  await admin.from("admin_actions").insert({
    admin_id: admin_user.id,
    action_type: "create_round",
    target_table: "rounds",
    target_id: round.id,
    details: { competitionId, roundNumber, title },
  });

  return NextResponse.json({ round });
}
