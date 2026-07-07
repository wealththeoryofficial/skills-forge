import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import ScoreEntryForm from "@/components/ScoreEntryForm";

interface PageProps {
  params: Promise<{ id: string }>;
}

// Supabase's generated types return joined relations as an array even for
// to-one joins in some query shapes; this normalizes either case.
function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function ReviewPage({ params }: PageProps) {
  const admin = await requireAdmin();
  const { id: roundId } = await params;
  if (!admin) redirect(`/login?next=/admin/rounds/${roundId}/review`);

  const supabase = await createClient();

  const { data: round } = await supabase
    .from("rounds")
    .select("id, title, round_number, competitions(title)")
    .eq("id", roundId)
    .single();

  const { data: challenges } = await supabase
    .from("challenges")
    .select("id, title, max_score, rubric")
    .eq("round_id", roundId);

  const challengeIds = (challenges || []).map((c) => c.id);

  const { data: submissions } = challengeIds.length
    ? await supabase
        .from("submissions")
        .select(
          "id, content_text, file_url, submitted_at, is_late, challenge_id, registration_id, scores(score, notes), registrations(user_id, team_id, users(display_name), teams(name))"
        )
        .in("challenge_id", challengeIds)
        .order("submitted_at")
    : { data: [] };

  if (!round) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Round not found.</p>
      </div>
    );
  }

  const competitionTitle = one(round.competitions)?.title;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">
        {competitionTitle} — Round {round.round_number}
      </h1>
      <p className="text-neutral-500 mb-8">Scoring console: {round.title}</p>

      <div className="space-y-6">
        {(submissions || []).map((s) => {
          const challenge = (challenges || []).find((c) => c.id === s.challenge_id);
          const registration = one(s.registrations);
          const team = one(registration?.teams);
          const entrantUser = one(registration?.users);
          const entrantName = registration?.team_id ? team?.name : entrantUser?.display_name;
          const existingScore = one(s.scores);

          return (
            <div key={s.id} className="rounded-xl border border-neutral-200 p-5 bg-white">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-medium">{entrantName ?? "Unknown entrant"}</p>
                  <p className="text-sm text-neutral-400">{challenge?.title}</p>
                </div>
                {s.is_late && (
                  <span className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                    Late submission
                  </span>
                )}
              </div>

              <pre className="text-sm bg-neutral-50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap mb-4 max-h-64 overflow-y-auto">
                {s.content_text || "(file submission — see file_url)"}
              </pre>

              <ScoreEntryForm
                submissionId={s.id}
                maxScore={challenge?.max_score ?? 100}
                existingScore={existingScore?.score}
                existingNotes={existingScore?.notes}
              />
            </div>
          );
        })}

        {(!submissions || submissions.length === 0) && (
          <p className="text-center text-neutral-400 text-sm py-12">
            No submissions yet for this round.
          </p>
        )}
      </div>
    </div>
  );
}
