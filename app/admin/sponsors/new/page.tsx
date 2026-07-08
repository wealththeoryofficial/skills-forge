import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import NewSponsorForm from "@/components/NewSponsorForm";

export default async function NewSponsorPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/login?next=/admin/sponsors/new");

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Add a sponsor</h1>
      <p className="text-neutral-500 mb-8">
        Optionally assign an existing user as the sponsor&apos;s rep right away.
      </p>
      <NewSponsorForm />
    </div>
  );
}
