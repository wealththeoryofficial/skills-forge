import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { requestToPay } from "@/lib/momo/client";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/sponsorship-deals/checkout
 * Body: { dealId: string, phoneNumber: string }
 *
 * Sponsor-only, and only once a platform admin has approved the deal's
 * terms (approved_by is set). Mirrors /api/payments/checkout's structure
 * exactly, but targets sponsorship_deal_id instead of registration_id.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { dealId, phoneNumber } = await req.json();

  if (!dealId || !phoneNumber) {
    return NextResponse.json({ error: "dealId and phoneNumber are required" }, { status: 400 });
  }

  const normalizedPhone = phoneNumber.replace(/[^0-9]/g, "").replace(/^0/, "250");

  const admin = createAdminClient();

  const { data: deal, error: dealError } = await admin
    .from("sponsorship_deals")
    .select("id, sponsor_id, amount_cents, status, approved_by, competitions(title)")
    .eq("id", dealId)
    .single();

  if (dealError || !deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from("users")
    .select("sponsor_id")
    .eq("id", user.id)
    .single();

  if (profile?.sponsor_id !== deal.sponsor_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!deal.approved_by) {
    return NextResponse.json(
      { error: "This deal hasn't been approved by an admin yet" },
      { status: 400 }
    );
  }

  if (deal.status !== "pending_payment") {
    return NextResponse.json({ error: "This deal is not awaiting payment" }, { status: 400 });
  }

  const competition = Array.isArray(deal.competitions) ? deal.competitions[0] : deal.competitions;
  const referenceId = uuidv4();
  const amountRwf = Math.round(deal.amount_cents / 100).toString();

  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .insert({
      sponsorship_deal_id: dealId,
      provider: "mtn_momo",
      provider_reference: referenceId,
      payer_msisdn: normalizedPhone,
      amount_cents: deal.amount_cents,
      currency: "RWF",
      status: "pending",
    })
    .select()
    .single();

  if (paymentError || !payment) {
    return NextResponse.json({ error: "Failed to create payment record" }, { status: 500 });
  }

  try {
    await requestToPay({
      referenceId,
      amount: amountRwf,
      payerMsisdn: normalizedPhone,
      payerMessage: `Sponsorship: ${competition?.title ?? "Skill Forge"}`,
      payeeNote: `Skill Forge sponsorship deal ${dealId}`,
    });
  } catch (err) {
    await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
    return NextResponse.json(
      { error: "Failed to initiate mobile money request", details: String(err) },
      { status: 502 }
    );
  }

  return NextResponse.json({
    paymentId: payment.id,
    referenceId,
    status: "pending",
    message: "Check your phone to approve the payment request.",
  });
}
