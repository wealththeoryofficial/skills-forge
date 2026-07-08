import { redirect } from "next/navigation";
import { requireSponsor } from "@/lib/auth/require-sponsor";
import { createClient } from "@/lib/supabase/server";
import NewDealForm from "@/components/NewDealForm";

export default async function NewDealPage() {
  const sponsor = await requireSponsor();
  if (!sponsor) redirect("/login?next=/dashboard/sponsor/new-deal");

  const supabase = await createClient();
  const { data: competitions } = await supabase
    .from("competitions")
    .select("id, title")
    .in("status", ["registration_open", "registration_closed", "in_progress"])
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Propose a sponsorship</h1>
      <p className="text-neutral-500 mb-8">
        A platform admin will review the terms before you're able to pay.
      </p>
      <NewDealForm competitions={competitions ?? []} />
    </div>
  );
}
