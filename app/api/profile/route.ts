import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * PATCH /api/profile
 * Body: { displayName?: string, phone?: string }
 * Updates the caller's own profile row. Email changes aren't handled here —
 * that goes through Supabase's own email-change flow (out of scope for v1).
 */
export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { displayName, phone } = await req.json();

  const updates: Record<string, string> = {};
  if (typeof displayName === "string" && displayName.trim().length >= 1) {
    updates.display_name = displayName.trim();
  }
  if (typeof phone === "string") {
    updates.phone = phone.trim();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { error } = await supabase.from("users").update(updates).eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
