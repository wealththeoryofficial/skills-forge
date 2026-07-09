"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

interface Competition {
  id: string;
  title: string;
}

export default function NewDealForm({ competitions }: { competitions: Competition[] }) {
  const router = useRouter();
  const [competitionId, setCompetitionId] = useState(competitions[0]?.id ?? "");
  const [amountRwf, setAmountRwf] = useState(0);
  const [placementDescription, setPlacementDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await fetchJson<{ deal: { id: string } }>("/api/sponsorship-deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competitionId, amountRwf, placementDescription }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to propose deal");
      return;
    }

    setSuccess(true);
    setTimeout(() => router.push("/dashboard/sponsor"), 1200);
  }

  if (competitions.length === 0) {
    return (
      <p className="text-neutral-500 text-sm">
        No competitions are currently open to propose a sponsorship for.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Competition</label>
        <select
          value={competitionId}
          onChange={(e) => setCompetitionId(e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {competitions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Sponsorship amount (RWF)
        </label>
        <input
          type="number"
          required
          min={1}
          value={amountRwf}
          onChange={(e) => setAmountRwf(Number(e.target.value))}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Requested placement (optional)
        </label>
        <textarea
          value={placementDescription}
          onChange={(e) => setPlacementDescription(e.target.value)}
          rows={3}
          placeholder="e.g. Logo on results page and homepage banner"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-600">Proposal sent. Redirecting…</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading ? "Sending…" : "Propose deal"}
      </button>
    </form>
  );
}
