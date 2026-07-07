import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import NewCompetitionForm from "@/components/NewCompetitionForm";

export default async function NewCompetitionPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/login?next=/admin/competitions/new");

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">New competition</h1>
      <p className="text-neutral-500 mb-8">Sets up registration immediately upon creation.</p>
      <NewCompetitionForm />
    </div>
  );
}
