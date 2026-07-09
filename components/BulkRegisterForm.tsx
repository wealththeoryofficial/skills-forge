"use client";

import { useState } from "react";
import { fetchJson } from "@/lib/fetch/json";

interface Result {
  email: string;
  status: string;
  registrationId?: string;
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  registered: { label: "Registered", className: "text-green-700 bg-green-50" },
  already_registered: { label: "Already registered", className: "text-neutral-500 bg-neutral-100" },
  no_account: { label: "No account found", className: "text-amber-700 bg-amber-50" },
  invalid_email: { label: "Invalid email", className: "text-red-700 bg-red-50" },
  failed: { label: "Failed", className: "text-red-700 bg-red-50" },
};

export default function BulkRegisterForm({ competitionId }: { competitionId: string }) {
  const [emailsText, setEmailsText] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResults(null);

    const emails = emailsText
      .split(/[\n,]+/)
      .map((e) => e.trim())
      .filter(Boolean);

    if (emails.length === 0) {
      setError("Enter at least one email.");
      return;
    }

    setLoading(true);

    const result = await fetchJson<{ results: Result[] }>("/api/schools/bulk-register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competitionId, emails }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Bulk registration failed");
      return;
    }

    setResults(result.data?.results ?? []);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">
            Student emails
          </label>
          <textarea
            required
            value={emailsText}
            onChange={(e) => setEmailsText(e.target.value)}
            rows={10}
            placeholder={"one@school.rw\ntwo@school.rw\nthree@school.rw"}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <p className="text-xs text-neutral-400 mt-1">One email per line, or comma-separated.</p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 text-white px-6 py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? "Registering…" : "Register all"}
        </button>
      </form>

      {results && (
        <div className="mt-8">
          <p className="text-sm font-medium text-neutral-700 mb-3">
            Results ({results.filter((r) => r.status === "registered").length} newly registered)
          </p>
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
            {results.map((r) => {
              const meta = STATUS_LABEL[r.status] ?? { label: r.status, className: "text-neutral-500 bg-neutral-100" };
              return (
                <li key={r.email} className="px-4 py-2.5 flex justify-between items-center bg-white">
                  <span className="text-sm">{r.email}</span>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${meta.className}`}>
                    {meta.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
