"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

export default function SubmissionForm({
  challengeId,
  initialContent,
  locked,
  alreadySubmitted,
  submittedAt,
  isLate,
}: {
  challengeId: string;
  initialContent: string;
  locked: boolean;
  alreadySubmitted: boolean;
  submittedAt?: string;
  isLate?: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);

    const result = await fetchJson("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId, contentText: content }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to submit");
      return;
    }

    setSaved(true);
    router.refresh();
  }

  if (locked) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-5 py-4">
        <p className="text-neutral-600 font-medium">Submissions are closed for this round.</p>
        {alreadySubmitted && (
          <p className="text-sm text-neutral-400 mt-1">
            Your submission was recorded{submittedAt ? ` at ${new Date(submittedAt).toLocaleString()}` : ""}.
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {alreadySubmitted && (
        <p className="text-sm text-neutral-500">
          You&apos;ve already submitted
          {submittedAt ? ` (${new Date(submittedAt).toLocaleString()})` : ""}. Resubmitting will
          replace your answer.
          {isLate && <span className="text-amber-600"> Your submission was marked late.</span>}
        </p>
      )}

      <textarea
        required
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={16}
        placeholder="Paste your code here…"
        className="w-full rounded-xl border border-neutral-300 px-4 py-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-600">Submission saved.</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-indigo-600 text-white px-6 py-2.5 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {loading ? "Submitting…" : alreadySubmitted ? "Resubmit" : "Submit"}
      </button>
    </form>
  );
}
