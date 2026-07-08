import { redirect } from "next/navigation";
import { requireSchoolAdmin } from "@/lib/auth/require-school-admin";
import { createClient } from "@/lib/supabase/server";

export default async function SchoolDashboardPage() {
  const schoolAdmin = await requireSchoolAdmin();
  if (!schoolAdmin) redirect("/login?next=/dashboard/school");

  const supabase = await createClient();

  const { data: school } = await supabase
    .from("schools")
    .select("id, name, contact_email")
    .eq("id", schoolAdmin.schoolId)
    .single();

  const { count: registeredCount } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("school_id", schoolAdmin.schoolId);

  const { count: confirmedCount } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("school_id", schoolAdmin.schoolId)
    .eq("status", "confirmed");

  const { data: openCompetitions } = await supabase
    .from("competitions")
    .select("id, title")
    .in("status", ["registration_open"])
    .in("format", ["individual", "both"]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">{school?.name}</h1>
      <p className="text-neutral-500 mb-8">School dashboard</p>

      <div className="grid grid-cols-2 gap-4 mb-10">
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Total registrations</p>
          <p className="text-2xl font-semibold">{registeredCount ?? 0}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Confirmed (paid)</p>
          <p className="text-2xl font-semibold">{confirmedCount ?? 0}</p>
        </div>
      </div>

      <h2 className="font-medium mb-4">Register students for a competition</h2>

      {openCompetitions && openCompetitions.length > 0 ? (
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
          {openCompetitions.map((c) => (
            <li key={c.id} className="px-4 py-3 flex justify-between items-center bg-white">
              <span className="font-medium">{c.title}</span>
              <a
                href={`/dashboard/school/bulk-register/${c.id}`}
                className="text-sm text-indigo-600 font-medium"
              >
                Bulk register →
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-400 text-sm">
          No competitions are currently open for individual registration.
        </p>
      )}

      <div className="mt-10 pt-8 border-t border-neutral-200">
        <a href="/dashboard/school/reports" className="text-sm text-indigo-600 font-medium">
          View performance report →
        </a>
      </div>
    </div>
  );
}
