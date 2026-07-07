"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<"checking" | "verified" | "pending">("checking");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email_confirmed_at) {
        setStatus("verified");
      } else {
        setStatus("pending");
      }
    });
  }, []);

  return (
    <div className="mx-auto max-w-sm px-4 py-16 text-center">
      {status === "checking" && <p className="text-neutral-500">Checking…</p>}

      {status === "pending" && (
        <>
          <h1 className="text-2xl font-semibold mb-2">Confirm your email</h1>
          <p className="text-neutral-500">
            We sent a confirmation link to your email address. Click it to activate your account,
            then come back here.
          </p>
        </>
      )}

      {status === "verified" && (
        <>
          <h1 className="text-2xl font-semibold mb-2">Email confirmed</h1>
          <p className="text-neutral-500 mb-6">You&apos;re all set.</p>
          <a
            href="/dashboard"
            className="inline-block rounded-lg bg-indigo-600 text-white px-6 py-2.5 font-medium hover:bg-indigo-700 transition"
          >
            Go to dashboard
          </a>
        </>
      )}
    </div>
  );
}
