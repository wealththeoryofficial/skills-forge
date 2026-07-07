import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createOrGetRegistration } from "@/lib/registrations/create";
import MomoCheckout from "@/components/MomoCheckout";

interface PageProps {
  params: Promise<{ competitionId: string }>;
}

export default async function TeamRegisterPage({ params }: PageProps) {
  const { competitionId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/dashboard/team/register/${competitionId}`);
  }

  const { data: team } = await supabase
    .from("teams")
    .select("id, name")
    .eq("captain_id", user.id)
    .maybeSingle();

  if (!team) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p className="text-neutral-500">
          You need to be a team captain to register a team.{" "}
          <a href="/dashboard/team" className="text-indigo-600 font-medium">
            Create a team →
          </a>
        </p>
      </div>
    );
  }

  const { data: competition } = await supabase
    .from("competitions")
    .select("id, title, entry_fee_team_cents, format")
    .eq("id", competitionId)
    .single();

  if (!competition) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Competition not found.</p>
      </div>
    );
  }

  if (competition.format !== "team" && competition.format !== "both") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">This competition doesn&apos;t accept team entries.</p>
      </div>
    );
  }

  const { data: existingReg } = await supabase
    .from("registrations")
    .select("id, status")
    .eq("competition_id", competitionId)
    .eq("team_id", team.id)
    .maybeSingle();

  if (existingReg?.status === "confirmed") {
    redirect("/dashboard/competitions");
  }

  let registrationId = existingReg?.id;

  if (!registrationId) {
    const result = await createOrGetRegistration(user.id, competitionId, team.id);
    if (result.error) {
      return (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <p className="text-red-600">{result.error}</p>
        </div>
      );
    }
    registrationId = result.registrationId;
  }

  if (!registrationId) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-red-600">Could not start registration. Please try again.</p>
      </div>
    );
  }

  const amountRwf = Math.round(competition.entry_fee_team_cents / 100);

  return (
    <div className="mx-auto max-w-md px-4 py-16 flex flex-col items-center">
      <h1 className="text-xl font-semibold mb-1 text-center">{competition.title}</h1>
      <p className="text-neutral-500 mb-1 text-center">Registering team: {team.name}</p>
      <p className="text-neutral-400 text-sm mb-8 text-center">
        The captain pays the team entry fee via MTN Mobile Money.
      </p>
      <MomoCheckout
        registrationId={registrationId}
        amountLabel={`${amountRwf.toLocaleString()} RWF`}
      />
    </div>
  );
}
