import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createOrGetRegistration } from "@/lib/registrations/create";
import MomoCheckout from "@/components/MomoCheckout";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PayPage({ params }: PageProps) {
  const { id: competitionId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/dashboard/competitions/${competitionId}/pay`);
  }

  const { data: competition } = await supabase
    .from("competitions")
    .select("id, title, entry_fee_individual_cents, currency")
    .eq("id", competitionId)
    .single();

  if (!competition) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Competition not found.</p>
      </div>
    );
  }

  // Individual registration only on this page for now — team flow lives at
  // /dashboard/team/register/[competitionId] and reuses the same MomoCheckout component.
  const { data: existingReg } = await supabase
    .from("registrations")
    .select("id, status")
    .eq("competition_id", competitionId)
    .eq("user_id", user.id)
    .maybeSingle();

  let registrationId = existingReg?.id;

  if (existingReg?.status === "confirmed") {
    redirect(`/dashboard/competitions`);
  }

  if (!registrationId) {
    const result = await createOrGetRegistration(user.id, competitionId);
    registrationId = result.registrationId;
  }

  if (!registrationId) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-red-600">Could not start registration. Please try again.</p>
      </div>
    );
  }

  const amountRwf = Math.round(competition.entry_fee_individual_cents / 100);

  return (
    <div className="mx-auto max-w-md px-4 py-16 flex flex-col items-center">
      <h1 className="text-xl font-semibold mb-1 text-center">{competition.title}</h1>
      <p className="text-neutral-500 mb-8 text-center">Complete your entry with MTN Mobile Money</p>
      <MomoCheckout
        registrationId={registrationId}
        amountLabel={`${amountRwf.toLocaleString()} RWF`}
      />
    </div>
  );
}
