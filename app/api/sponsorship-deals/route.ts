import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/sponsorship-deals
 * Body: { competitionId: string, amountRwf: number, placementDescription?: string }
 *
 * Sponsor-only. Creates a deal proposal in 'pending_payment' status but
 * requires admin approval (approved_by set) before checkout is allowed —
 * see /api/sponsorship-deals/checkout. This two-step flow (propose, then
 * admin approves terms, then pay) matches the brief's requirement that
 * sponsor placement/reporting terms are reviewed, not just auto-accepted.
 *
 * PATCH /api/sponsorship-deals
 * Body: { dealId: string, action: 'approve' | 'cancel' }
 * Admin-only.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, sponsor_id")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "sponsor" || !profile.sponsor_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { competitionId, amountRwf, placementDescription } = await req.json();

  if (!competitionId || !amountRwf || amountRwf <= 0) {
    return NextResponse.json(
      { error: "competitionId and a positive amountRwf are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: competition } = await admin
    .from("competitions")
    .select("id")
    .eq("id", competitionId)
    .maybeSingle();

  if (!competition) {
    return NextResponse.json({ error: "Competition not found" }, { status: 404 });
  }

  const { data: deal, error } = await admin
    .from("sponsorship_deals")
    .insert({
      sponsor_id: profile.sponsor_id,
      competition_id: competitionId,
      amount_cents: Math.round(amountRwf * 100),
      currency: "RWF",
      placement_description: placementDescription ?? null,
      status: "pending_payment",
    })
    .select()
    .single();

  if (error || !deal) {
    return NextResponse.json({ error: "Failed to create deal proposal" }, { status: 500 });
  }

  return NextResponse.json({ deal });
}

export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { dealId, action } = await req.json();

  if (!dealId || !["approve", "cancel"].includes(action)) {
    return NextResponse.json({ error: "dealId and a valid action are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  if (action === "approve") {
    const { error } = await admin
      .from("sponsorship_deals")
      .update({ approved_by: user.id, approved_at: new Date().toISOString() })
      .eq("id", dealId);

    if (error) {
      return NextResponse.json({ error: "Failed to approve deal" }, { status: 500 });
    }
  } else {
    const { error } = await admin
      .from("sponsorship_deals")
      .update({ status: "cancelled" })
      .eq("id", dealId);

    if (error) {
      return NextResponse.json({ error: "Failed to cancel deal" }, { status: 500 });
    }
  }

  await admin.from("admin_actions").insert({
    admin_id: user.id,
    action_type: `sponsorship_deal_${action}`,
    target_table: "sponsorship_deals",
    target_id: dealId,
    details: {},
  });

  return NextResponse.json({ success: true });
}
