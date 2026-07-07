import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RosterManager from "@/components/RosterManager";

export default async function RosterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/team/roster");
  }

  const { data: team } = await supabase
    .from("teams")
    .select("id, name, team_members(id, user_id, status, users(display_name, email))")
    .eq("captain_id", user.id)
    .maybeSingle();

  if (!team) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p className="text-neutral-500">
          You need to create a team first.{" "}
          <a href="/dashboard/team" className="text-indigo-600 font-medium">
            Create one →
          </a>
        </p>
      </div>
    );
  }

  const { data: pendingInvites } = await supabase
    .from("team_invites")
    .select("id, email, created_at")
    .eq("team_id", team.id)
    .eq("status", "pending");

  const activeMembers = (team.team_members || [])
    .filter((m: { status: string }) => m.status === "active")
    .map((m: { id: string; user_id: string; users: { display_name: string; email: string } | { display_name: string; email: string }[] }) => ({
      id: m.id,
      user_id: m.user_id,
      users: Array.isArray(m.users) ? m.users[0] : m.users,
    }));

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Manage roster</h1>
      <p className="text-neutral-500 mb-8">{team.name}</p>

      <RosterManager
        teamId={team.id}
        members={activeMembers}
        pendingInvites={pendingInvites ?? []}
      />
    </div>
  );
}
