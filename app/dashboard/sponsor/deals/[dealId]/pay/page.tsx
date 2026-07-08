import { redirect } from "next/navigation";
import { requireSponsor } from "@/lib/auth/require-sponsor";
import { createClient } from "@/lib/supabase/server";
import SponsorMomoCheckout from "@/components/SponsorMomoCheckout";

interface PageProps {
  params: Promise<{ dealId: string }>;
}

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function PayDealPage({ params }: PageProps) {
  const sponsor = await requireSponsor();
  const { dealId } = await params;
  if (!sponsor) redirect(`/login?next=/dashboard/sponsor/deals/${dealId}/pay`);

  const supabase = await createClient();

  const { data: deal } = await supabase
    .from("sponsorship_deals")
    .select("id, sponsor_id, amount_cents, status, approved_by, competitions(title)")
    .eq("id", dealId)
    .single();

  if (!deal || deal.sponsor_id !== sponsor.sponsorId) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">Deal not found.</p>
      </div>
    );
  }

  if (!deal.approved_by) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-amber-700">This deal hasn&apos;t been approved by an admin yet.</p>
      </div>
    );
  }

  if (deal.status !== "pending_payment") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-neutral-500">This deal is not awaiting payment.</p>
      </div>
    );
  }

  const competition = one(deal.competitions);
  const amountRwf = Math.round(deal.amount_cents / 100);

  return (
    <div className="mx-auto max-w-md px-4 py-16 flex flex-col items-center">
      <h1 className="text-xl font-semibold mb-1 text-center">{competition?.title}</h1>
      <p className="text-neutral-500 mb-8 text-center">Complete your sponsorship payment</p>
      <SponsorMomoCheckout dealId={deal.id} amountLabel={`${amountRwf.toLocaleString()} RWF`} />
    </div>
  );
}
