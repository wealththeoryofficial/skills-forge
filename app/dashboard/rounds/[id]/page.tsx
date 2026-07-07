import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RoundCountdown from "@/components/RoundCountdown";

interface PageProps {
  params: Promise<{ id: string }>;
}

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function RoundPage({ params }: PageProps) {
  const { id: roundId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/dashboard/rounds/${roundId}`);
  }

  const { data: round } = await supabase
    .from("rounds")
    .select("id, title, round_number, starts_at, ends_at, status, competition_id, competitions(title)")
    .eq("id", roundId)
    .single();

  if (!round) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Round not found.</p>
      </div>
    );
  }

  const competitionTitle = one(round.competitions)?.title;

  const { data: challenges } = await supabase
    .from("challenges")
    .select("id, title, max_score, sort_order")
    .eq("round_id", roundId)
    .order("sort_order");

  // Figure out the caller's registration for this competition so we can show
  // which challenges already have a submission.
  const { data: ownReg } = await supabase
    .from("registrations")
    .select("id")
    .eq("competition_id", round.competition_id)
    .eq("user_id", user.id)
    .maybeSingle();

  let registrationId = ownReg?.id;

  if (!registrationId) {
    const { data: captainedTeam } = await supabase
      .from("teams")
      .select("id")
      .eq("captain_id", user.id)
      .maybeSingle();

    if (captainedTeam) {
      const { data: teamReg } = await supabase
        .from("registrations")
        .select("id")
        .eq("competition_id", round.competition_id)
        .eq("team_id", captainedTeam.id)
        .maybeSingle();
      registrationId = teamReg?.id;
    }
  }

  const challengeIds = (challenges || []).map((c) => c.id);

  const { data: mySubmissions } = registrationId && challengeIds.length
    ? await supabase
        .from("submissions")
        .select("challenge_id, submitted_at")
        .eq("registration_id", registrationId)
        .in("challenge_id", challengeIds)
    : { data: [] };

  const submittedChallengeIds = new Set((mySubmissions || []).map((s) => s.challenge_id));

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <p className="text-sm text-neutral-400 mb-1">{competitionTitle}</p>
      <h1 className="text-2xl font-semibold mb-1">
        Round {round.round_number}: {round.title}
      </h1>

      <RoundCountdown startsAt={round.starts_at} endsAt={round.ends_at} status={round.status} />

      <div className="flex justify-between items-center mt-8 mb-4">
        <h2 className="font-medium">Challenges</h2>
        <a
          href={`/dashboard/rounds/${roundId}/leaderboard`}
          className="text-sm text-indigo-600 font-medium"
        >
          View leaderboard →
        </a>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {(challenges || []).map((c) => {
          const submitted = submittedChallengeIds.has(c.id);
          return (
            <li key={c.id} className="bg-white">
              <a
                href={`/dashboard/rounds/${roundId}/challenges/${c.id}`}
                className="px-4 py-3 flex justify-between items-center hover:bg-neutral-50 transition"
              >
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-sm text-neutral-400">Max score: {c.max_score}</p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full font-medium ${
                    submitted
                      ? "bg-green-50 text-green-700"
                      : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {submitted ? "Submitted" : "Not submitted"}
                </span>
              </a>
            </li>
          );
        })}
        {(!challenges || challenges.length === 0) && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">
            No challenges published yet.
          </li>
        )}
      </ul>
    </div>
  );
}
