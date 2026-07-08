import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/admin/schools
 * Body: { name: string, contactEmail: string, contactPhone?: string, address?: string, adminEmail?: string }
 *
 * Platform-admin only. Creates a school. If adminEmail is provided and
 * matches an existing user, that user is promoted to school_admin and
 * linked to this school.
 */
export async function POST(req: NextRequest) {
  const admin_user = await requireAdmin();
  if (!admin_user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, contactEmail, contactPhone, address, adminEmail } = await req.json();

  if (!name || !contactEmail) {
    return NextResponse.json({ error: "name and contactEmail are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: school, error } = await admin
    .from("schools")
    .insert({
      name,
      contact_email: contactEmail,
      contact_phone: contactPhone ?? null,
      address: address ?? null,
      created_by: admin_user.id,
    })
    .select()
    .single();

  if (error || !school) {
    return NextResponse.json({ error: error?.message || "Failed to create school" }, { status: 500 });
  }

  let adminAssigned = false;

  if (adminEmail) {
    const { data: targetUser } = await admin
      .from("users")
      .select("id")
      .eq("email", adminEmail.trim().toLowerCase())
      .maybeSingle();

    if (targetUser) {
      await admin
        .from("users")
        .update({ role: "school_admin", school_id: school.id })
        .eq("id", targetUser.id);
      adminAssigned = true;
    }
  }

  await admin.from("admin_actions").insert({
    admin_id: admin_user.id,
    action_type: "create_school",
    target_table: "schools",
    target_id: school.id,
    details: { name, adminEmail, adminAssigned },
  });

  return NextResponse.json({ school, adminAssigned });
}
