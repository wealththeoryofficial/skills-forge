import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CreateTeamForm from "@/components/CreateTeamForm";

export default async function TeamDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/team");
  }

  const { data: captainedTeam } = await supabase
    .from("teams")
    .select("*, team_members(id, status, users(display_name, email))")
    .eq("captain_id", user.id)
    .maybeSingle();

  if (!captainedTeam) {
    // Check if they're a member (not captain) of some team
    const { data: membership } = await supabase
      .from("team_members")
      .select("teams(id, name, captain_id, users:captain_id(display_name, email))")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (membership?.teams) {
      const team = Array.isArray(membership.teams) ? membership.teams[0] : membership.teams;
      return (
        <div className="mx-auto max-w-lg px-4 py-16">
          <h1 className="text-2xl font-semibold mb-2">{team.name}</h1>
          <p className="text-neutral-500">
            You&apos;re a member of this team. Only the captain can manage the roster and register
            for competitions.
          </p>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-sm px-4 py-16">
        <h1 className="text-2xl font-semibold mb-1">Create a team</h1>
        <p className="text-neutral-500 mb-8">
          You&apos;ll be the captain — able to manage the roster and register for team
          competitions.
        </p>
        <CreateTeamForm />
      </div>
    );
  }

  const activeMembers = (captainedTeam.team_members || []).filter(
    (m: { status: string }) => m.status === "active"
  );

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">{captainedTeam.name}</h1>
      <p className="text-neutral-500 mb-8">You are the captain of this team.</p>

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-medium">Roster ({activeMembers.length})</h2>
        <a href="/dashboard/team/roster" className="text-sm text-indigo-600 font-medium">
          Manage roster →
        </a>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {activeMembers.map((m: { id: string; users: { display_name: string; email: string } }) => (
          <li key={m.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <span>{m.users.display_name}</span>
            <span className="text-sm text-neutral-400">{m.users.email}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
