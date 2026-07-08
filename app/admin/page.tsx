import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/login?next=/admin");

  const supabase = await createClient();

  const { data: competitions } = await supabase
    .from("competitions")
    .select("id, title, status, starts_at")
    .order("created_at", { ascending: false });

  const { count: pendingReviews } = await supabase
    .from("submissions")
    .select("id, scores(id)", { count: "exact", head: true })
    .is("scores", null);

  const { data: schools } = await supabase
    .from("schools")
    .select("id, name, status")
    .order("created_at", { ascending: false });

  const { data: sponsors } = await supabase
    .from("sponsors")
    .select("id, name, status")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Admin overview</h1>
      <div className="flex items-center justify-between mb-8">
        <p className="text-neutral-500">Skill Forge platform administration</p>
        <a href="/admin/analytics" className="text-sm text-indigo-600 font-medium">
          View analytics →
        </a>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-10">
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Competitions</p>
          <p className="text-2xl font-semibold">{competitions?.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Pending reviews</p>
          <p className="text-2xl font-semibold">{pendingReviews ?? 0}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Schools</p>
          <p className="text-2xl font-semibold">{schools?.length ?? 0}</p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="font-medium">Competitions</h2>
        <a
          href="/admin/competitions/new"
          className="text-sm rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium hover:bg-indigo-700 transition"
        >
          + New competition
        </a>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden mb-10">
        {(competitions || []).map((c) => (
          <li key={c.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <div>
              <p className="font-medium">{c.title}</p>
              <p className="text-sm text-neutral-400 capitalize">{c.status.replace("_", " ")}</p>
            </div>
            <a
              href={`/admin/competitions/${c.id}/rounds`}
              className="text-sm text-indigo-600 font-medium"
            >
              Manage →
            </a>
          </li>
        ))}
        {(!competitions || competitions.length === 0) && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">
            No competitions yet.
          </li>
        )}
      </ul>

      <div className="flex justify-between items-center mb-4">
        <h2 className="font-medium">Schools</h2>
        <a
          href="/admin/schools/new"
          className="text-sm rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium hover:bg-indigo-700 transition"
        >
          + Add school
        </a>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden mb-10">
        {(schools || []).map((s) => (
          <li key={s.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <span className="font-medium">{s.name}</span>
            <span className="text-sm text-neutral-400 capitalize">{s.status}</span>
          </li>
        ))}
        {(!schools || schools.length === 0) && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No schools yet.</li>
        )}
      </ul>

      <div className="flex justify-between items-center mb-4">
        <h2 className="font-medium">Sponsors</h2>
        <div className="flex gap-3">
          <a href="/admin/sponsorship-deals" className="text-sm text-indigo-600 font-medium self-center">
            Review deals →
          </a>
          <a
            href="/admin/sponsors/new"
            className="text-sm rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium hover:bg-indigo-700 transition"
          >
            + Add sponsor
          </a>
        </div>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {(sponsors || []).map((s) => (
          <li key={s.id} className="px-4 py-3 flex justify-between items-center bg-white">
            <span className="font-medium">{s.name}</span>
            <span className="text-sm text-neutral-400 capitalize">{s.status}</span>
          </li>
        ))}
        {(!sponsors || sponsors.length === 0) && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No sponsors yet.</li>
        )}
      </ul>
    </div>
  );
}
