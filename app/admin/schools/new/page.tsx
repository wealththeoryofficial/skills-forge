import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import NewSchoolForm from "@/components/NewSchoolForm";

export default async function NewSchoolPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/login?next=/admin/schools/new");

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Add a school</h1>
      <p className="text-neutral-500 mb-8">
        Optionally assign an existing user as the school&apos;s admin right away.
      </p>
      <NewSchoolForm />
    </div>
  );
}
