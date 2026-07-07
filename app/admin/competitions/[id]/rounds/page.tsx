import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import CreateRoundForm from "@/components/CreateRoundForm";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CompetitionRoundsPage({ params }: PageProps) {
  const admin = await requireAdmin();
  const { id: competitionId } = await params;
  if (!admin) redirect(`/login?next=/admin/competitions/${competitionId}/rounds`);

  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("id, title")
    .eq("id", competitionId)
    .single();

  const { data: rounds } = await supabase
    .from("rounds")
    .select("id, round_number, title, starts_at, ends_at, status")
    .eq("competition_id", competitionId)
    .order("round_number");

  if (!competition) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Competition not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">{competition.title}</h1>
      <p className="text-neutral-500 mb-8">Rounds</p>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden mb-10">
        {(rounds || []).map((r) => (
          <li key={r.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <div>
              <p className="font-medium">
                Round {r.round_number}: {r.title}
              </p>
              <p className="text-sm text-neutral-400 capitalize">{r.status}</p>
            </div>
            <a href={`/admin/rounds/${r.id}/review`} className="text-sm text-indigo-600 font-medium">
              Review submissions →
            </a>
          </li>
        ))}
        {(!rounds || rounds.length === 0) && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No rounds yet.</li>
        )}
      </ul>

      <h2 className="font-medium mb-4">Add a round</h2>
      <CreateRoundForm
        competitionId={competitionId}
        nextRoundNumber={(rounds?.length ?? 0) + 1}
      />
    </div>
  );
}
