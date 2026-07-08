import { redirect } from "next/navigation";
import { requireSchoolAdmin } from "@/lib/auth/require-school-admin";
import { createClient } from "@/lib/supabase/server";
import BulkRegisterForm from "@/components/BulkRegisterForm";

interface PageProps {
  params: Promise<{ competitionId: string }>;
}

export default async function BulkRegisterPage({ params }: PageProps) {
  const schoolAdmin = await requireSchoolAdmin();
  const { competitionId } = await params;
  if (!schoolAdmin) redirect(`/login?next=/dashboard/school/bulk-register/${competitionId}`);

  const supabase = await createClient();
  const { data: competition } = await supabase
    .from("competitions")
    .select("id, title, entry_fee_individual_cents")
    .eq("id", competitionId)
    .single();

  if (!competition) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Competition not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Bulk register students</h1>
      <p className="text-neutral-500 mb-8">{competition.title}</p>

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 mb-8 text-sm text-amber-800">
        Students must already have a Skill Forge account under the email you enter. Registering
        creates the entry but does not pay the entry fee — each student (or the school) still
        needs to complete payment separately.
      </div>

      <BulkRegisterForm competitionId={competitionId} />
    </div>
  );
}
