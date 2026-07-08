"use client";

import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    // Hard navigation — same reasoning as login: guarantees the server sees
    // the cleared session cookie on the very next request instead of
    // possibly rendering a stale client-cached tree.
    window.location.href = "/";
  }

  return (
    <button
      onClick={handleSignOut}
      className="text-sm font-medium text-ink/70 hover:text-ink transition"
    >
      Log out
    </button>
  );
}
