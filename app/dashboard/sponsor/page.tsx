import { redirect } from "next/navigation";
import { requireSponsor } from "@/lib/auth/require-sponsor";
import { createClient } from "@/lib/supabase/server";

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  pending_payment: { label: "Awaiting approval", className: "bg-neutral-100 text-neutral-500" },
  confirmed: { label: "Confirmed", className: "bg-green-50 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-700" },
  refunded: { label: "Refunded", className: "bg-neutral-100 text-neutral-500" },
};

export default async function SponsorDashboardPage() {
  const sponsor = await requireSponsor();
  if (!sponsor) redirect("/login?next=/dashboard/sponsor");

  const supabase = await createClient();

  const { data: sponsorOrg } = await supabase
    .from("sponsors")
    .select("id, name")
    .eq("id", sponsor.sponsorId)
    .single();

  const { data: deals } = await supabase
    .from("sponsorship_deals")
    .select("id, amount_cents, status, approved_by, placement_description, created_at, competitions(id, title)")
    .eq("sponsor_id", sponsor.sponsorId)
    .order("created_at", { ascending: false });

  const confirmedTotal = (deals || [])
    .filter((d) => d.status === "confirmed")
    .reduce((sum, d) => sum + d.amount_cents, 0);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">{sponsorOrg?.name}</h1>
      <p className="text-neutral-500 mb-8">Sponsor dashboard</p>

      <div className="grid grid-cols-2 gap-4 mb-10">
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Total deals</p>
          <p className="text-2xl font-semibold">{deals?.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-sm text-neutral-500">Confirmed sponsorship</p>
          <p className="text-2xl font-semibold">{(confirmedTotal / 100).toLocaleString()} RWF</p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="font-medium">Your deals</h2>
        <a
          href="/dashboard/sponsor/new-deal"
          className="text-sm rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium hover:bg-indigo-700 transition"
        >
          + Propose a deal
        </a>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {(deals || []).map((d) => {
          const competition = one(d.competitions);
          const meta = STATUS_LABEL[d.status] ?? STATUS_LABEL.pending_payment;
          const canPay = d.status === "pending_payment" && d.approved_by;

          return (
            <li key={d.id} className="px-4 py-3 flex justify-between items-center bg-white">
              <div>
                <p className="font-medium">{competition?.title}</p>
                <p className="text-sm text-neutral-400">
                  {(d.amount_cents / 100).toLocaleString()} RWF
                  {d.placement_description ? ` · ${d.placement_description}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${meta.className}`}>
                  {d.approved_by || d.status !== "pending_payment" ? meta.label : "Awaiting approval"}
                </span>
                {canPay && (
                  <a
                    href={`/dashboard/sponsor/deals/${d.id}/pay`}
                    className="text-sm text-indigo-600 font-medium"
                  >
                    Pay →
                  </a>
                )}
              </div>
            </li>
          );
        })}
        {(!deals || deals.length === 0) && (
          <li className="px-4 py-8 text-center text-neutral-400 text-sm">
            No deals yet. Propose one for an open competition.
          </li>
        )}
      </ul>
    </div>
  );
}
