import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/admin/sponsors
 * Body: { name, contactEmail, contactPhone?, websiteUrl?, sponsorUserEmail? }
 *
 * Platform-admin only. Creates a sponsor org. If sponsorUserEmail matches an
 * existing user, that user is promoted to role 'sponsor' and linked.
 * Mirrors /api/admin/schools exactly.
 */
export async function POST(req: NextRequest) {
  const admin_user = await requireAdmin();
  if (!admin_user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, contactEmail, contactPhone, websiteUrl, sponsorUserEmail } = await req.json();

  if (!name || !contactEmail) {
    return NextResponse.json({ error: "name and contactEmail are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: sponsor, error } = await admin
    .from("sponsors")
    .insert({
      name,
      contact_email: contactEmail,
      contact_phone: contactPhone ?? null,
      website_url: websiteUrl ?? null,
      created_by: admin_user.id,
    })
    .select()
    .single();

  if (error || !sponsor) {
    return NextResponse.json({ error: error?.message || "Failed to create sponsor" }, { status: 500 });
  }

  let repAssigned = false;

  if (sponsorUserEmail) {
    const { data: targetUser } = await admin
      .from("users")
      .select("id")
      .eq("email", sponsorUserEmail.trim().toLowerCase())
      .maybeSingle();

    if (targetUser) {
      await admin
        .from("users")
        .update({ role: "sponsor", sponsor_id: sponsor.id })
        .eq("id", targetUser.id);
      repAssigned = true;
    }
  }

  await admin.from("admin_actions").insert({
    admin_id: admin_user.id,
    action_type: "create_sponsor",
    target_table: "sponsors",
    target_id: sponsor.id,
    details: { name, sponsorUserEmail, repAssigned },
  });

  return NextResponse.json({ sponsor, repAssigned });
}
