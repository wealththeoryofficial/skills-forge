"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Without this, there's a real gap: middleware refreshes the session cookie
 * on the server side, but a client-side navigation (Link clicks, etc.) can
 * still serve a cached/stale server-rendered tree that doesn't reflect the
 * current session — which shows up as "got logged out" when clicking into
 * a protected page, even though the session is actually fine.
 *
 * This listens to Supabase's client-side auth events and forces a hard
 * router.refresh() whenever the session actually changes (sign in, sign out,
 * or a token refresh), so server components always re-read cookies fresh
 * instead of serving a stale render.
 */
export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = useRef(createClient()).current;

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        router.refresh();
      }
    });

    return () => subscription.unsubscribe();
  }, [router, supabase]);

  return <>{children}</>;
}
