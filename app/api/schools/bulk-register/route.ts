import { NextRequest, NextResponse } from "next/server";
import { requireSchoolAdmin } from "@/lib/auth/require-school-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { createOrGetRegistration } from "@/lib/registrations/create";

/**
 * POST /api/schools/bulk-register
 * Body: { competitionId: string, emails: string[] }
 *
 * School-admin only. Registers each email as an individual entrant,
 * attributed to the admin's school. Emails without an existing Skill Forge
 * account are skipped and reported back — v1 has no student-invite-to-signup
 * flow (unlike team invites, which do support this).
 *
 * Returns a per-email result so the admin can see exactly what happened,
 * rather than an all-or-nothing failure.
 */
export async function POST(req: NextRequest) {
  const schoolAdmin = await requireSchoolAdmin();
  if (!schoolAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { competitionId, emails } = await req.json();

  if (!competitionId || !Array.isArray(emails) || emails.length === 0) {
    return NextResponse.json(
      { error: "competitionId and a non-empty emails array are required" },
      { status: 400 }
    );
  }

  if (emails.length > 200) {
    return NextResponse.json(
      { error: "Bulk registration is limited to 200 emails per request" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const results: { email: string; status: string; registrationId?: string }[] = [];

  for (const rawEmail of emails) {
    const email = String(rawEmail).trim().toLowerCase();

    if (!email || !email.includes("@")) {
      results.push({ email: rawEmail, status: "invalid_email" });
      continue;
    }

    const { data: targetUser } = await admin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (!targetUser) {
      results.push({ email, status: "no_account" });
      continue;
    }

    const result = await createOrGetRegistration(
      targetUser.id,
      competitionId,
      undefined,
      schoolAdmin.schoolId
    );

    if (result.error) {
      results.push({ email, status: "failed" });
      continue;
    }

    results.push({
      email,
      status: result.alreadyExists ? "already_registered" : "registered",
      registrationId: result.registrationId,
    });
  }

  await admin.from("admin_actions").insert({
    admin_id: schoolAdmin.user.id,
    action_type: "school_bulk_register",
    target_table: "registrations",
    target_id: competitionId,
    details: { schoolId: schoolAdmin.schoolId, emailCount: emails.length, results },
  });

  return NextResponse.json({ results });
}
