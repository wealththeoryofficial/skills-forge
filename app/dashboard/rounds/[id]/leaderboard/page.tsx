import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ id: string }>;
}

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function LeaderboardPage({ params }: PageProps) {
  const { id: roundId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/dashboard/rounds/${roundId}/leaderboard`);
  }

  const { data: round } = await supabase
    .from("rounds")
    .select("id, title, round_number, competitions(title)")
    .eq("id", roundId)
    .single();

  const { data: entries } = await supabase
    .from("leaderboard_entries")
    .select(
      "rank, total_score, registration_id, registrations(user_id, team_id, users(display_name), teams(name))"
    )
    .eq("round_id", roundId)
    .order("rank", { nullsFirst: false });

  if (!round) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Round not found.</p>
      </div>
    );
  }

  const competitionTitle = one(round.competitions)?.title;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <p className="text-sm text-neutral-400 mb-1">{competitionTitle}</p>
      <h1 className="text-2xl font-semibold mb-8">
        Round {round.round_number} Leaderboard
      </h1>

      <ul className="rounded-xl border border-neutral-200 overflow-hidden divide-y divide-neutral-200">
        {(entries || []).map((e) => {
          const registration = one(e.registrations);
          const team = one(registration?.teams);
          const entrantUser = one(registration?.users);
          const name = registration?.team_id ? team?.name : entrantUser?.display_name;
          const isTopThree = e.rank !== null && e.rank <= 3;

          return (
            <li
              key={e.registration_id}
              className={`px-4 py-3 flex justify-between items-center ${
                isTopThree ? "bg-indigo-50" : "bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold ${
                    isTopThree ? "bg-indigo-600 text-white" : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {e.rank ?? "–"}
                </span>
                <span className="font-medium">{name ?? "Unknown entrant"}</span>
              </div>
              <span className="text-sm text-neutral-500 tabular-nums">{e.total_score} pts</span>
            </li>
          );
        })}
        {(!entries || entries.length === 0) && (
          <li className="px-4 py-8 text-center text-neutral-400 text-sm">
            No scores posted yet — check back once submissions have been reviewed.
          </li>
        )}
      </ul>

      <p className="text-xs text-neutral-400 mt-4 text-center">
        Ties are broken by earliest final submission time.
      </p>
    </div>
  );
}
