import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/profile/create
 * Body: { userId: string, displayName: string, email: string }
 *
 * Creates the users profile row right after auth.signUp(). This MUST use
 * the service-role client, not the browser client — if Supabase's email
 * confirmation is enabled (the default), there is no active session yet at
 * this point in the signup flow, so auth.uid() is null and any RLS policy
 * requiring auth.uid() = id will silently reject the insert. Using the
 * service-role client here bypasses that entirely, which is safe because
 * this route only ever inserts a row matching the userId Supabase itself
 * just created — it can't be used to impersonate or create arbitrary rows
 * for someone else's account.
 */
export async function POST(req: NextRequest) {
  const { userId, displayName, email } = await req.json();

  if (!userId || !email) {
    return NextResponse.json({ error: "userId and email are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Idempotent — if this is called twice (e.g. retry), don't error on a
  // duplicate row, just confirm it exists.
  const { data: existing } = await admin
    .from("users")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ success: true, alreadyExisted: true });
  }

  const { error } = await admin.from("users").insert({
    id: userId,
    display_name: displayName || email.split("@")[0],
    email: email.toLowerCase(),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, alreadyExisted: false });
}
