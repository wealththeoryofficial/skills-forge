"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

export default function CreateRoundForm({
  competitionId,
  nextRoundNumber,
}: {
  competitionId: string;
  nextRoundNumber: number;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    startsAt: "",
    endsAt: "",
    isElimination: false,
    challengeTitle: "",
    challengePrompt: "",
    challengeMaxScore: 100,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await fetchJson("/api/admin/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competitionId,
        roundNumber: nextRoundNumber,
        ...form,
      }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to create round");
      return;
    }

    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Round {nextRoundNumber} title
        </label>
        <input
          type="text"
          required
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Starts at</label>
          <input
            type="datetime-local"
            required
            value={form.startsAt}
            onChange={(e) => update("startsAt", e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Ends at</label>
          <input
            type="datetime-local"
            required
            value={form.endsAt}
            onChange={(e) => update("endsAt", e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={form.isElimination}
          onChange={(e) => update("isElimination", e.target.checked)}
        />
        This round eliminates participants
      </label>

      <hr className="border-neutral-200" />

      <p className="text-sm font-medium text-neutral-700">First challenge (optional — you can add more later)</p>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Challenge title</label>
        <input
          type="text"
          value={form.challengeTitle}
          onChange={(e) => update("challengeTitle", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Prompt</label>
        <textarea
          value={form.challengePrompt}
          onChange={(e) => update("challengePrompt", e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Max score</label>
        <input
          type="number"
          min={1}
          value={form.challengeMaxScore}
          onChange={(e) => update("challengeMaxScore", Number(e.target.value))}
          className="w-32 rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading ? "Creating…" : "Create round"}
      </button>
    </form>
  );
}
