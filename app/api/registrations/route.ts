import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createOrGetRegistration } from "@/lib/registrations/create";

/**
 * POST /api/registrations
 * Body: { competitionId: string, teamId?: string }
 *
 * Creates a "pending_payment" registration. If teamId is omitted, this is an
 * individual registration for the calling user. If teamId is provided, the
 * caller must be that team's captain.
 *
 * Does NOT collect payment — that happens after, via /api/payments/checkout
 * using the registrationId this returns.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { competitionId, teamId } = await req.json();

  if (!competitionId) {
    return NextResponse.json({ error: "competitionId is required" }, { status: 400 });
  }

  const result = await createOrGetRegistration(user.id, competitionId, teamId);

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status ?? 500 });
  }

  return NextResponse.json({
    registrationId: result.registrationId,
    alreadyExists: result.alreadyExists,
  });
}
