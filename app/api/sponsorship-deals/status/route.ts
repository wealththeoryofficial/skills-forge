import { NextRequest, NextResponse } from "next/server";
import { checkTransactionStatus } from "@/lib/momo/client";
import { createAdminClient } from "@/lib/supabase/server";
import { notifyUser } from "@/lib/notifications/create";

/**
 * GET /api/sponsorship-deals/status?paymentId=...
 * Mirrors /api/payments/status exactly, but confirms a sponsorship_deal
 * instead of a registration on success.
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

  if (error || !payment || !payment.sponsorship_deal_id) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (payment.status !== "pending") {
    return NextResponse.json({ status: payment.status });
  }

  let momoStatus;
  try {
    momoStatus = await checkTransactionStatus(payment.provider_reference);
  } catch {
    return NextResponse.json({ status: "pending", note: "status check failed, will retry" });
  }

  const now = new Date().toISOString();

  if (momoStatus.status === "SUCCESSFUL") {
    await admin
      .from("payments")
      .update({ status: "successful", paid_at: now, status_checked_at: now })
      .eq("id", paymentId);

    await admin
      .from("sponsorship_deals")
      .update({ status: "confirmed" })
      .eq("id", payment.sponsorship_deal_id);

    // Notify the platform admin who approved the deal, and the sponsor rep.
    const { data: deal } = await admin
      .from("sponsorship_deals")
      .select("approved_by, sponsor_id, competitions(title)")
      .eq("id", payment.sponsorship_deal_id)
      .single();

    if (deal) {
      const competition = Array.isArray(deal.competitions) ? deal.competitions[0] : deal.competitions;

      if (deal.approved_by) {
        await notifyUser(
          deal.approved_by,
          "payment_confirmed",
          "Sponsorship payment confirmed",
          `Sponsorship for ${competition?.title ?? "a competition"} is now confirmed.`
        );
      }

      const { data: sponsorRep } = await admin
        .from("users")
        .select("id")
        .eq("sponsor_id", deal.sponsor_id)
        .maybeSingle();

      if (sponsorRep) {
        await notifyUser(
          sponsorRep.id,
          "payment_confirmed",
          "Payment confirmed",
          `Your sponsorship for ${competition?.title ?? "the competition"} is confirmed.`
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

  await admin.from("payments").update({ status_checked_at: now }).eq("id", paymentId);
  return NextResponse.json({ status: "pending" });
}
