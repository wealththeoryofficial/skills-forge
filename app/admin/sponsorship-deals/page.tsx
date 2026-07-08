import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import DealReviewActions from "@/components/DealReviewActions";

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function SponsorshipDealsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/login?next=/admin/sponsorship-deals");

  const supabase = await createClient();

  const { data: deals } = await supabase
    .from("sponsorship_deals")
    .select(
      "id, amount_cents, status, approved_by, placement_description, created_at, sponsors(name), competitions(title)"
    )
    .order("created_at", { ascending: false });

  const pending = (deals || []).filter((d) => !d.approved_by && d.status === "pending_payment");
  const others = (deals || []).filter((d) => d.approved_by || d.status !== "pending_payment");

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Sponsorship deals</h1>
      <p className="text-neutral-500 mb-10">Review proposals and approve terms before payment.</p>

      <h2 className="font-medium mb-4 text-amber-700">Awaiting your approval ({pending.length})</h2>
      <ul className="divide-y divide-neutral-200 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden mb-10">
        {pending.map((d) => {
          const sponsor = one(d.sponsors);
          const competition = one(d.competitions);
          return (
            <li key={d.id} className="px-4 py-4 bg-white">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-medium">{sponsor?.name}</p>
                  <p className="text-sm text-neutral-500">{competition?.title}</p>
                </div>
                <p className="font-mono text-sm">{(d.amount_cents / 100).toLocaleString()} RWF</p>
              </div>
              {d.placement_description && (
                <p className="text-sm text-neutral-500 mb-3">{d.placement_description}</p>
              )}
              <DealReviewActions dealId={d.id} />
            </li>
          );
        })}
        {pending.length === 0 && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm bg-white">
            Nothing awaiting approval.
          </li>
        )}
      </ul>

      <h2 className="font-medium mb-4">All deals</h2>
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {others.map((d) => {
          const sponsor = one(d.sponsors);
          const competition = one(d.competitions);
          return (
            <li key={d.id} className="px-4 py-3 flex justify-between items-center bg-white">
              <div>
                <p className="font-medium">{sponsor?.name}</p>
                <p className="text-sm text-neutral-400">{competition?.title}</p>
              </div>
              <span className="text-xs px-2 py-1 rounded-full font-medium bg-neutral-100 text-neutral-600 capitalize">
                {d.status.replace("_", " ")}
              </span>
            </li>
          );
        })}
        {others.length === 0 && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No other deals yet.</li>
        )}
      </ul>
    </div>
  );
}
