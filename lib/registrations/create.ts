import { createAdminClient } from "@/lib/supabase/server";

export interface CreateRegistrationResult {
  registrationId?: string;
  alreadyExists: boolean;
  error?: string;
  status?: number;
}

/**
 * Core registration logic, shared between the /api/registrations route handler
 * and server components that need to create-or-fetch a registration inline
 * (e.g. the pay page) without a redundant HTTP round-trip.
 *
 * schoolId is optional and only set when a school admin bulk-registers a
 * student — it attributes the registration to the school for reporting.
 * Existing callers that don't pass it are unaffected.
 */
export async function createOrGetRegistration(
  userId: string,
  competitionId: string,
  teamId?: string,
  schoolId?: string
): Promise<CreateRegistrationResult> {
  const admin = createAdminClient();

  const { data: competition, error: compError } = await admin
    .from("competitions")
    .select("id, format, status")
    .eq("id", competitionId)
    .single();

  if (compError || !competition) {
    return { alreadyExists: false, error: "Competition not found", status: 404 };
  }

  if (competition.status !== "registration_open") {
    return {
      alreadyExists: false,
      error: "Registration is not open for this competition",
      status: 400,
    };
  }

  if (teamId) {
    if (competition.format !== "team" && competition.format !== "both") {
      return { alreadyExists: false, error: "This competition does not accept team entries", status: 400 };
    }

    const { data: team, error: teamError } = await admin
      .from("teams")
      .select("id, captain_id")
      .eq("id", teamId)
      .single();

    if (teamError || !team) {
      return { alreadyExists: false, error: "Team not found", status: 404 };
    }

    if (team.captain_id !== userId) {
      return { alreadyExists: false, error: "Only the team captain can register the team", status: 403 };
    }

    const { data: existing } = await admin
      .from("registrations")
      .select("id")
      .eq("competition_id", competitionId)
      .eq("team_id", teamId)
      .maybeSingle();

    if (existing) {
      return { registrationId: existing.id, alreadyExists: true };
    }

    const { data: registration, error: regError } = await admin
      .from("registrations")
      .insert({ competition_id: competitionId, team_id: teamId, status: "pending_payment" })
      .select()
      .single();

    if (regError || !registration) {
      return { alreadyExists: false, error: "Failed to create registration", status: 500 };
    }

    return { registrationId: registration.id, alreadyExists: false };
  }

  if (competition.format !== "individual" && competition.format !== "both") {
    return { alreadyExists: false, error: "This competition does not accept individual entries", status: 400 };
  }

  const { data: existing } = await admin
    .from("registrations")
    .select("id")
    .eq("competition_id", competitionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    return { registrationId: existing.id, alreadyExists: true };
  }

  const { data: registration, error: regError } = await admin
    .from("registrations")
    .insert({
      competition_id: competitionId,
      user_id: userId,
      status: "pending_payment",
      school_id: schoolId ?? null,
    })
    .select()
    .single();

  if (regError || !registration) {
    return { alreadyExists: false, error: "Failed to create registration", status: 500 };
  }

  return { registrationId: registration.id, alreadyExists: false };
}
