"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch/json";

interface Member {
  id: string;
  user_id: string;
  users: { display_name: string; email: string };
}

interface PendingInvite {
  id: string;
  email: string;
  created_at: string;
}

export default function RosterManager({
  teamId,
  members,
  pendingInvites,
}: {
  teamId: string;
  members: Member[];
  pendingInvites: PendingInvite[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(null);
    setLoading(true);

    const result = await fetchJson<{ invited: boolean }>(`/api/teams/${teamId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error || "Failed to add member");
      return;
    }

    setSaved(
      result.data?.invited
        ? "No account yet — they'll join automatically once they sign up with this email."
        : "Added to the team."
    );
    setEmail("");
    router.refresh();
  }

  async function handleRemove(userId: string) {
    if (!confirm("Remove this member from the team?")) return;

    try {
      const res = await fetch(`/api/teams/${teamId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (res.ok) {
        router.refresh();
      }
    } catch {
      // Network error — no state was optimistically changed, so nothing to
      // roll back; the person can just retry the click.
    }
  }

  return (
    <div className="space-y-8">
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {members.map((m) => (
          <li key={m.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <div>
              <p className="font-medium">{m.users.display_name}</p>
              <p className="text-sm text-neutral-400">{m.users.email}</p>
            </div>
            <button
              onClick={() => handleRemove(m.user_id)}
              className="text-sm text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </li>
        ))}
        {members.length === 0 && pendingInvites.length === 0 && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No members yet.</li>
        )}
      </ul>

      {pendingInvites.length > 0 && (
        <div>
          <p className="text-sm font-medium text-neutral-700 mb-2">Pending invites</p>
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
            {pendingInvites.map((invite) => (
              <li
                key={invite.id}
                className="px-4 py-3 flex justify-between items-center bg-amber-50"
              >
                <span className="text-sm text-neutral-700">{invite.email}</span>
                <span className="text-xs text-amber-700 font-medium">Awaiting signup</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleAdd} className="space-y-3">
        <label className="block text-sm font-medium text-neutral-700">
          Add member by email
        </label>
        <div className="flex gap-2">
          <input
            type="email"
            required
            placeholder="teammate@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium hover:bg-indigo-700 transition disabled:opacity-50"
          >
            {loading ? "Adding…" : "Add"}
          </button>
        </div>
        <p className="text-xs text-neutral-400">
          If they don&apos;t have an account yet, they&apos;ll join automatically once they sign
          up with this email.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && <p className="text-sm text-green-600">{saved}</p>}
      </form>
    </div>
  );
}
