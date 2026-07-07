import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req: NextRequest) {
  const admin_user = await requireAdmin();
  if (!admin_user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const {
    title,
    description,
    format,
    entryFeeIndividualRwf,
    entryFeeTeamRwf,
    rulesText,
    prizeDescription,
    registrationClosesAt,
    startsAt,
    endsAt,
  } = body;

  if (!title || !format) {
    return NextResponse.json({ error: "title and format are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const slug = slugify(title);

  const { data: competition, error } = await admin
    .from("competitions")
    .insert({
      title,
      slug,
      description: description ?? null,
      format,
      entry_fee_individual_cents: Math.round((entryFeeIndividualRwf ?? 0) * 100),
      entry_fee_team_cents: Math.round((entryFeeTeamRwf ?? 0) * 100),
      currency: "RWF",
      status: "registration_open",
      registration_opens_at: new Date().toISOString(),
      registration_closes_at: registrationClosesAt ?? null,
      starts_at: startsAt ?? null,
      ends_at: endsAt ?? null,
      rules_text: rulesText ?? null,
      prize_description: prizeDescription ?? null,
      created_by: admin_user.id,
    })
    .select()
    .single();

  if (error || !competition) {
    return NextResponse.json(
      { error: error?.message || "Failed to create competition" },
      { status: 500 }
    );
  }

  await admin.from("admin_actions").insert({
    admin_id: admin_user.id,
    action_type: "create_competition",
    target_table: "competitions",
    target_id: competition.id,
    details: { title, format },
  });

  return NextResponse.json({ competition });
}
