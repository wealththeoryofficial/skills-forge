import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

function one<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export default async function AnalyticsPage() {
  const admin_user = await requireAdmin();
  if (!admin_user) redirect("/login?next=/admin/analytics");

  const admin = createAdminClient();

  // ---------- Registrations & conversion ----------
  const { data: allRegs } = await admin
    .from("registrations")
    .select("id, status, created_at, school_id, competitions(id, title)");

  const totalRegs = allRegs?.length ?? 0;
  const confirmedRegs = (allRegs || []).filter((r) => r.status === "confirmed");
  const pendingRegs = (allRegs || []).filter((r) => r.status === "pending_payment");
  const conversionRate = totalRegs > 0 ? Math.round((confirmedRegs.length / totalRegs) * 100) : 0;

  // ---------- Completion (confirmed entrants who submitted at least once) ----------
  const { data: submissions } = await admin.from("submissions").select("registration_id");
  const submittedRegIds = new Set((submissions || []).map((s) => s.registration_id));
  const confirmedWhoSubmitted = confirmedRegs.filter((r) => submittedRegIds.has(r.id)).length;
  const completionRate =
    confirmedRegs.length > 0 ? Math.round((confirmedWhoSubmitted / confirmedRegs.length) * 100) : 0;

  // ---------- Revenue ----------
  const { data: payments } = await admin
    .from("payments")
    .select("amount_cents, status, currency");
  const successfulPayments = (payments || []).filter((p) => p.status === "successful");
  const totalRevenueCents = successfulPayments.reduce((sum, p) => sum + p.amount_cents, 0);
  const totalRevenue = totalRevenueCents / 100;
  const failedPayments = (payments || []).filter((p) => p.status === "failed").length;
  const paymentSuccessRate =
    (payments?.length ?? 0) > 0
      ? Math.round((successfulPayments.length / (payments?.length ?? 1)) * 100)
      : 0;

  // ---------- Per-competition breakdown ----------
  const byCompetition = new Map<string, { title: string; total: number; confirmed: number }>();
  for (const r of allRegs || []) {
    const competition = one(r.competitions);
    if (!competition) continue;
    const entry = byCompetition.get(competition.id) ?? {
      title: competition.title,
      total: 0,
      confirmed: 0,
    };
    entry.total++;
    if (r.status === "confirmed") entry.confirmed++;
    byCompetition.set(competition.id, entry);
  }

  // ---------- School participation ----------
  const { data: schools } = await admin.from("schools").select("id, name");
  const schoolRegCounts = new Map<string, number>();
  for (const r of allRegs || []) {
    if (!r.school_id) continue;
    schoolRegCounts.set(r.school_id, (schoolRegCounts.get(r.school_id) ?? 0) + 1);
  }
  const schoolBreakdown = (schools || [])
    .map((s) => ({ name: s.name, count: schoolRegCounts.get(s.id) ?? 0 }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);

  // ---------- Registrations over time (last 14 days) ----------
  const now = new Date();
  const days: { label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const day = new Date(now);
    day.setDate(day.getDate() - i);
    const dayStr = day.toISOString().slice(0, 10);
    const count = (allRegs || []).filter((r) => r.created_at.slice(0, 10) === dayStr).length;
    days.push({ label: dayStr.slice(5), count });
  }
  const maxDayCount = Math.max(...days.map((d) => d.count), 1);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Analytics</h1>
      <p className="text-neutral-500 mb-10">Computed from live registration, payment, and submission data.</p>

      {/* Top-line stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <Stat label="Total registrations" value={totalRegs.toString()} />
        <Stat label="Conversion rate" value={`${conversionRate}%`} sub="pending → confirmed" />
        <Stat label="Completion rate" value={`${completionRate}%`} sub="confirmed who submitted" />
        <Stat label="Revenue" value={`${totalRevenue.toLocaleString()} RWF`} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-10">
        <Stat label="Confirmed" value={confirmedRegs.length.toString()} tone="green" />
        <Stat label="Pending payment" value={pendingRegs.length.toString()} tone="amber" />
        <Stat label="Payment success rate" value={`${paymentSuccessRate}%`} sub={`${failedPayments} failed`} />
      </div>

      {/* Registrations over time */}
      <h2 className="font-medium mb-4">Registrations — last 14 days</h2>
      <div className="rounded-xl border border-neutral-200 bg-white p-5 mb-10">
        <div className="flex items-end gap-1.5 h-32">
          {days.map((d) => (
            <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full bg-indigo-500 rounded-t"
                style={{ height: `${Math.max((d.count / maxDayCount) * 100, d.count > 0 ? 6 : 2)}%` }}
                title={`${d.label}: ${d.count}`}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-1.5 mt-2">
          {days.map((d, i) => (
            <div key={d.label} className="flex-1 text-center">
              {i % 3 === 0 && <span className="text-[10px] text-neutral-400">{d.label}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Per-competition breakdown */}
      <h2 className="font-medium mb-4">By competition</h2>
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden mb-10">
        {Array.from(byCompetition.values()).map((c) => (
          <li key={c.title} className="px-4 py-3 flex justify-between items-center bg-white">
            <span className="font-medium">{c.title}</span>
            <span className="text-sm text-neutral-500">
              {c.confirmed} confirmed / {c.total} total
            </span>
          </li>
        ))}
        {byCompetition.size === 0 && (
          <li className="px-4 py-6 text-center text-neutral-400 text-sm">No registrations yet.</li>
        )}
      </ul>

      {/* School participation */}
      {schoolBreakdown.length > 0 && (
        <>
          <h2 className="font-medium mb-4">School participation</h2>
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
            {schoolBreakdown.map((s) => (
              <li key={s.name} className="px-4 py-3 flex justify-between items-center bg-white">
                <span className="font-medium">{s.name}</span>
                <span className="text-sm text-neutral-500">{s.count} registrations</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "green" | "amber";
}) {
  const valueColor = tone === "green" ? "text-green-600" : tone === "amber" ? "text-amber-600" : "text-neutral-900";
  return (
    <div className="rounded-xl border border-neutral-200 p-4 bg-white">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className={`text-2xl font-semibold ${valueColor}`}>{value}</p>
      {sub && <p className="text-xs text-neutral-400 mt-0.5">{sub}</p>}
    </div>
  );
}
