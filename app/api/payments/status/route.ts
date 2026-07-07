import { NextRequest, NextResponse } from "next/server";
import { checkTransactionStatus } from "@/lib/momo/client";
import { createAdminClient } from "@/lib/supabase/server";
import { notifyUser } from "@/lib/notifications/create";

/**
 * GET /api/payments/status?paymentId=...
 *
 * Client polls this every few seconds after checkout. It re-checks MTN only if
 * the payment is still "pending" in our DB — once it's terminal (successful/failed/
 * expired), we just return the stored status without hitting MTN again.
 *
 * On first transition to "successful," this route is the ONLY place that flips
 * the registration to "confirmed" — keep that logic here, not duplicated elsewhere.
 */
export async function GET(req: NextRequest) {
  const paymentId = req.nextUrl.searchParams.get("paymentId");

  if (!paymentId) {
    return NextResponse.json({ error: "paymentId is required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: payment, error } = await admin
    .from("payments")
    .select("*")
    .eq("id", paymentId)
    .single();

  if (error || !payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  // Already terminal — no need to re-poll MTN.
  if (payment.status !== "pending") {
    return NextResponse.json({ status: payment.status });
  }

  let momoStatus;
  try {
    momoStatus = await checkTransactionStatus(payment.provider_reference);
  } catch (err) {
    // Transient network/API error — report still-pending, client will retry.
    return NextResponse.json({ status: "pending", note: "status check failed, will retry" });
  }

  const now = new Date().toISOString();

  if (momoStatus.status === "SUCCESSFUL") {
    await admin
      .from("payments")
      .update({ status: "successful", paid_at: now, status_checked_at: now })
      .eq("id", paymentId);

    // Confirm the registration — this is the single source of truth transition.
    await admin
      .from("registrations")
      .update({ status: "confirmed" })
      .eq("id", payment.registration_id);

    // Notify whoever owns this registration — the individual, or the team captain.
    const { data: registration } = await admin
      .from("registrations")
      .select("user_id, team_id, competitions(title), teams(captain_id)")
      .eq("id", payment.registration_id)
      .single();

    if (registration) {
      const competition = Array.isArray(registration.competitions)
        ? registration.competitions[0]
        : registration.competitions;
      const team = Array.isArray(registration.teams) ? registration.teams[0] : registration.teams;
      const recipientId = registration.user_id ?? team?.captain_id;

      if (recipientId) {
        await notifyUser(
          recipientId,
          "payment_confirmed",
          "Payment confirmed",
          `Your entry for ${competition?.title ?? "the competition"} is confirmed.`
        );
      }
    }

    return NextResponse.json({ status: "successful" });
  }

  if (momoStatus.status === "FAILED") {
    await admin
      .from("payments")
      .update({ status: "failed", status_checked_at: now })
      .eq("id", paymentId);

    return NextResponse.json({ status: "failed", reason: momoStatus.reason });
  }

  // Still pending on MTN's side
  await admin.from("payments").update({ status_checked_at: now }).eq("id", paymentId);
  return NextResponse.json({ status: "pending" });
}
