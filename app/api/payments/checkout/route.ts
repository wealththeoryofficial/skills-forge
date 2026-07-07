import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { requestToPay } from "@/lib/momo/client";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/payments/checkout
 * Body: { registrationId: string, phoneNumber: string }
 *
 * This only INITIATES the MoMo request. It does not confirm payment.
 * The client should start polling /api/payments/status?paymentId=... right after this returns.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { registrationId, phoneNumber } = await req.json();

  if (!registrationId || !phoneNumber) {
    return NextResponse.json(
      { error: "registrationId and phoneNumber are required" },
      { status: 400 }
    );
  }

  // Normalize phone to MoMo's expected format (2507XXXXXXXX, no +)
  const normalizedPhone = phoneNumber.replace(/[^0-9]/g, "").replace(/^0/, "250");

  const admin = createAdminClient();

  // Fetch registration + competition to determine amount and confirm ownership
  const { data: registration, error: regError } = await admin
    .from("registrations")
    .select("id, user_id, team_id, competition_id, competitions(entry_fee_individual_cents, entry_fee_team_cents, title)")
    .eq("id", registrationId)
    .single();

  if (regError || !registration) {
    return NextResponse.json({ error: "Registration not found" }, { status: 404 });
  }

  // Basic ownership check for individual registrations.
  // (Team registrations should verify caller is the captain — omitted here for brevity,
  // enforce via RLS policy in Supabase in addition to this check.)
  if (registration.user_id && registration.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const competition = Array.isArray(registration.competitions)
    ? registration.competitions[0]
    : registration.competitions;

  const amountCents = registration.team_id
    ? competition.entry_fee_team_cents
    : competition.entry_fee_individual_cents;

  if (!amountCents || amountCents <= 0) {
    return NextResponse.json({ error: "Invalid entry fee for this competition" }, { status: 400 });
  }

  const referenceId = uuidv4();
  // MoMo Rwanda amounts are whole RWF, no decimal subunit — convert cents-style storage to plain RWF.
  const amountRwf = Math.round(amountCents / 100).toString();

  // Create the pending payment record BEFORE calling MTN, so we never lose track
  // of an initiated request even if the app crashes right after.
  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .insert({
      registration_id: registrationId,
      provider: "mtn_momo",
      provider_reference: referenceId,
      payer_msisdn: normalizedPhone,
      amount_cents: amountCents,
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
      payerMessage: `Entry fee: ${competition.title}`,
      payeeNote: `Skill Forge registration ${registrationId}`,
    });
  } catch (err) {
    // Mark as failed immediately if MTN rejected the request outright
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
