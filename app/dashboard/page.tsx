import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("display_name, role")
    .eq("id", user.id)
    .single();

  // Registrations owned directly by this user (individual entries)
  const { data: ownRegs } = await supabase
    .from("registrations")
    .select("id, status, competitions(id, title, slug, format)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Registrations for a team this user captains
  const { data: captainedTeam } = await supabase
    .from("teams")
    .select("id, name")
    .eq("captain_id", user.id)
    .maybeSingle();

  let teamRegs: typeof ownRegs = [];
  if (captainedTeam) {
    const { data } = await supabase
      .from("registrations")
      .select("id, status, competitions(id, title, slug, format)")
      .eq("team_id", captainedTeam.id)
      .order("created_at", { ascending: false });
    teamRegs = data ?? [];
  }

  const allRegs = [...(ownRegs ?? []), ...teamRegs];
  const confirmedRegs = allRegs.filter((r) => r.status === "confirmed");
  const pendingRegs = allRegs.filter((r) => r.status === "pending_payment");

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">
        Welcome back{profile?.display_name ? `, ${profile.display_name}` : ""}
      </h1>
      <p className="text-neutral-500 mb-10">Here's where things stand.</p>

      {allRegs.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
          <p className="text-neutral-500 mb-4">You haven&apos;t entered a competition yet.</p>
          <a
            href="/competitions"
            className="inline-block rounded-lg bg-indigo-600 text-white px-5 py-2.5 font-medium hover:bg-indigo-700 transition"
          >
            Browse competitions
          </a>
        </div>
      ) : (
        <>
          {pendingRegs.length > 0 && (
            <div className="mb-8">
              <h2 className="font-medium mb-3 text-amber-700">Awaiting payment</h2>
              <ul className="divide-y divide-neutral-200 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
                {pendingRegs.map((r) => {
                  const competition = one(r.competitions);
                  return (
                    <li key={r.id} className="px-4 py-3 flex justify-between items-center">
                      <span className="font-medium">{competition?.title}</span>
                      <a
                        href={`/competitions/${competition?.slug}`}
                        className="text-sm text-amber-800 font-medium"
                      >
                        Complete payment →
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div>
            <h2 className="font-medium mb-3">Your competitions</h2>
            <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
              {confirmedRegs.map((r) => {
                const competition = one(r.competitions);
                return (
                  <li key={r.id} className="px-4 py-3 flex justify-between items-center bg-white">
                    <div>
                      <p className="font-medium">{competition?.title}</p>
                      <p className="text-sm text-green-600">Confirmed</p>
                    </div>
                    <a
                      href={`/competitions/${competition?.slug}`}
                      className="text-sm text-indigo-600 font-medium"
                    >
                      View →
                    </a>
                  </li>
                );
              })}
              {confirmedRegs.length === 0 && (
                <li className="px-4 py-6 text-center text-neutral-400 text-sm">
                  No confirmed entries yet.
                </li>
              )}
            </ul>
          </div>
        </>
      )}

      <div className="grid sm:grid-cols-3 gap-4 mt-10">
        <a
          href="/dashboard/team"
          className="rounded-xl border border-neutral-200 bg-white p-5 hover:border-neutral-300 transition"
        >
          <p className="font-medium">Team</p>
          <p className="text-sm text-neutral-400">Manage roster</p>
        </a>
        <a
          href="/dashboard/notifications"
          className="rounded-xl border border-neutral-200 bg-white p-5 hover:border-neutral-300 transition"
        >
          <p className="font-medium">Notifications</p>
          <p className="text-sm text-neutral-400">Recent activity</p>
        </a>
        <a
          href="/dashboard/settings"
          className="rounded-xl border border-neutral-200 bg-white p-5 hover:border-neutral-300 transition"
        >
          <p className="font-medium">Settings</p>
          <p className="text-sm text-neutral-400">Profile & password</p>
        </a>
      </div>
    </div>
  );
}
