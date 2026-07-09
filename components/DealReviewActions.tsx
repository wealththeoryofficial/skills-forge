"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DealReviewActions({ dealId }: { dealId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "cancel" | null>(null);

  async function act(action: "approve" | "cancel") {
    if (action === "cancel" && !confirm("Cancel this sponsorship proposal?")) return;

    setLoading(action);
    try {
      const res = await fetch("/api/sponsorship-deals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId, action }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => act("approve")}
        disabled={loading !== null}
        className="text-sm rounded-lg bg-indigo-600 text-white px-4 py-1.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading === "approve" ? "Approving…" : "Approve"}
      </button>
      <button
        onClick={() => act("cancel")}
        disabled={loading !== null}
        className="text-sm rounded-lg border border-neutral-300 px-4 py-1.5 font-medium hover:bg-neutral-50 transition disabled:opacity-50"
      >
        {loading === "cancel" ? "Cancelling…" : "Cancel"}
      </button>
    </div>
  );
}
