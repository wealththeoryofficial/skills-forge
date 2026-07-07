import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SubmissionForm from "@/components/SubmissionForm";

interface PageProps {
  params: Promise<{ id: string; challengeId: string }>;
}

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function ChallengePage({ params }: PageProps) {
  const { id: roundId, challengeId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/dashboard/rounds/${roundId}/challenges/${challengeId}`);
  }

  const { data: challenge } = await supabase
    .from("challenges")
    .select("id, title, prompt_text, max_score, rubric, round_id, rounds(status, ends_at, competition_id)")
    .eq("id", challengeId)
    .single();

  if (!challenge) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Challenge not found.</p>
      </div>
    );
  }

  const round = one(challenge.rounds);
  const locked = round
    ? ["locked", "scored", "finalized"].includes(round.status)
    : false;

  // Find caller's registration for this competition (individual or team-captain)
  const { data: ownReg } = await supabase
    .from("registrations")
    .select("id")
    .eq("competition_id", round?.competition_id)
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
        .eq("competition_id", round?.competition_id)
        .eq("team_id", captainedTeam.id)
        .maybeSingle();
      registrationId = teamReg?.id;
    }
  }

  const { data: existingSubmission } = registrationId
    ? await supabase
        .from("submissions")
        .select("content_text, submitted_at, is_late, scores(score, notes)")
        .eq("challenge_id", challengeId)
        .eq("registration_id", registrationId)
        .maybeSingle()
    : { data: null };

  const existingScore = existingSubmission ? one(existingSubmission.scores) : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">{challenge.title}</h1>
      <p className="text-neutral-400 mb-6">Max score: {challenge.max_score}</p>

      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 mb-8 whitespace-pre-wrap text-sm leading-relaxed">
        {challenge.prompt_text}
      </div>

      {existingScore && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-5 py-4 mb-8">
          <p className="text-sm text-green-700 font-medium">
            Reviewed — {existingScore.score} / {challenge.max_score}
          </p>
          {existingScore.notes && (
            <p className="text-sm text-green-700 mt-1">{existingScore.notes}</p>
          )}
        </div>
      )}

      {!registrationId && (
        <p className="text-red-600 text-sm mb-4">
          You don&apos;t have a confirmed registration for this competition.
        </p>
      )}

      {registrationId && (
        <SubmissionForm
          challengeId={challengeId}
          initialContent={existingSubmission?.content_text ?? ""}
          locked={locked}
          alreadySubmitted={!!existingSubmission}
          submittedAt={existingSubmission?.submitted_at}
          isLate={existingSubmission?.is_late}
        />
      )}
    </div>
  );
}
