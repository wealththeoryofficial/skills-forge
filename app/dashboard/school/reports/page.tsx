import { redirect } from "next/navigation";
import { requireSchoolAdmin } from "@/lib/auth/require-school-admin";
import { createClient } from "@/lib/supabase/server";

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function SchoolReportsPage() {
  const schoolAdmin = await requireSchoolAdmin();
  if (!schoolAdmin) redirect("/login?next=/dashboard/school/reports");

  const supabase = await createClient();

  const { data: registrations } = await supabase
    .from("registrations")
    .select(
      "id, status, created_at, competitions(title), users(display_name, email)"
    )
    .eq("school_id", schoolAdmin.schoolId)
    .order("created_at", { ascending: false });

  const total = registrations?.length ?? 0;
  const confirmed = (registrations || []).filter((r) => r.status === "confirmed").length;
  const pending = (registrations || []).filter((r) => r.status === "pending_payment").length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Performance report</h1>
      <p className="text-neutral-500 mb-8">All registrations attributed to your school</p>

      <div className="grid grid-cols-3 gap-4 mb-10">
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Total</p>
          <p className="text-2xl font-semibold">{total}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Confirmed</p>
          <p className="text-2xl font-semibold text-green-600">{confirmed}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Pending payment</p>
          <p className="text-2xl font-semibold text-amber-600">{pending}</p>
        </div>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {(registrations || []).map((r) => {
          const competition = one(r.competitions);
          const student = one(r.users);
          return (
            <li key={r.id} className="px-4 py-3 flex justify-between items-center bg-white">
              <div>
                <p className="font-medium">{student?.display_name ?? "Unknown"}</p>
                <p className="text-sm text-neutral-400">{competition?.title}</p>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full font-medium ${
                  r.status === "confirmed"
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {r.status.replace("_", " ")}
              </span>
            </li>
          );
        })}
        {(!registrations || registrations.length === 0) && (
          <li className="px-4 py-8 text-center text-neutral-400 text-sm">
            No registrations yet.
          </li>
        )}
      </ul>
    </div>
  );
}
