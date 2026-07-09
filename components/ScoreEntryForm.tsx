"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

export default function ScoreEntryForm({
  submissionId,
  maxScore,
  existingScore,
  existingNotes,
}: {
  submissionId: string;
  maxScore: number;
  existingScore?: number;
  existingNotes?: string;
}) {
  const router = useRouter();
  const [score, setScore] = useState(existingScore?.toString() ?? "");
  const [notes, setNotes] = useState(existingNotes ?? "");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);

    const result = await fetchJson("/api/admin/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId, score: Number(score), notes }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to save score");
      return;
    }

    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2 items-center">
        <input
          type="number"
          required
          min={0}
          max={maxScore}
          value={score}
          onChange={(e) => setScore(e.target.value)}
          placeholder={`0-${maxScore}`}
          className="w-24 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <span className="text-sm text-neutral-400">/ {maxScore}</span>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? "Saving…" : existingScore !== undefined ? "Update" : "Save"}
        </button>
      </div>
      {saved && <p className="text-xs text-green-600">Saved — leaderboard updated.</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
