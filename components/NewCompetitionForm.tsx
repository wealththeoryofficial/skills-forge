"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewCompetitionForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    format: "both",
    entryFeeIndividualRwf: 0,
    entryFeeTeamRwf: 0,
    rulesText: "",
    prizeDescription: "",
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

    const res = await fetch("/api/admin/competitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();

    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Failed to create competition");
      return;
    }

    router.push(`/admin/competitions/${data.competition.id}/rounds`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Title</label>
        <input
          type="text"
          required
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
        <textarea
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Format</label>
        <select
          value={form.format}
          onChange={(e) => update("format", e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="individual">Individual only</option>
          <option value="team">Team only</option>
          <option value="both">Individual + team</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">
            Individual fee (RWF)
          </label>
          <input
            type="number"
            min={0}
            value={form.entryFeeIndividualRwf}
            onChange={(e) => update("entryFeeIndividualRwf", Number(e.target.value))}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Team fee (RWF)</label>
          <input
            type="number"
            min={0}
            value={form.entryFeeTeamRwf}
            onChange={(e) => update("entryFeeTeamRwf", Number(e.target.value))}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Rules text</label>
        <textarea
          value={form.rulesText}
          onChange={(e) => update("rulesText", e.target.value)}
          rows={4}
          placeholder="Published scoring rubric, tiebreak rules, etc."
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Prize description (non-cash)
        </label>
        <input
          type="text"
          value={form.prizeDescription}
          onChange={(e) => update("prizeDescription", e.target.value)}
          placeholder="e.g. 3 months credits + certificate"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading ? "Creating…" : "Create competition"}
      </button>
    </form>
  );
}
