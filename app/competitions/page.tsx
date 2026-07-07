import Link from "next/link";
import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";
import StatusChip from "@/components/StatusChip";
import { createClient } from "@/lib/supabase/server";

const STATUS_CHIP: Record<string, "open" | "live" | "locked"> = {
  registration_open: "open",
  registration_closed: "locked",
  in_progress: "live",
  completed: "locked",
  archived: "locked",
};

export default async function CompetitionsPage() {
  const supabase = await createClient();
  const { data: competitions } = await supabase
    .from("competitions")
    .select("id, title, slug, status, description, format, prize_description")
    .neq("status", "draft")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />

      <section className="mx-auto max-w-5xl px-6 pt-14 pb-6">
        <p className="font-mono text-xs tracking-widest text-mint-dim font-bold mb-3">
          ALL SEASONS
        </p>
        <h1 className="font-display font-black text-4xl text-ink mb-3">Competitions</h1>
        <p className="text-ink/60 max-w-lg">
          Every active and past Skill Forge season. Entry fees and formats vary by competition —
          check the rules before you register.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid gap-4">
          {(competitions || []).map((c) => (
            <Link
              key={c.id}
              href={`/competitions/${c.slug}`}
              className="block bg-white rounded-xl border border-ink/10 p-6 hover:border-ink/30 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <StatusChip status={STATUS_CHIP[c.status] ?? "locked"} />
                    <span className="text-xs font-mono text-ink/40 uppercase tracking-wide">
                      {c.format === "both" ? "Individual + Team" : c.format}
                    </span>
                  </div>
                  <p className="font-display font-bold text-xl text-ink mb-1">{c.title}</p>
                  {c.description && (
                    <p className="text-sm text-ink/60 max-w-lg">{c.description}</p>
                  )}
                </div>
                {c.prize_description && (
                  <div className="text-right shrink-0 hidden sm:block">
                    <p className="text-xs text-ink/40 uppercase tracking-wide mb-1">Prize</p>
                    <p className="text-sm text-ink/70 max-w-[180px]">{c.prize_description}</p>
                  </div>
                )}
              </div>
            </Link>
          ))}

          {(!competitions || competitions.length === 0) && (
            <div className="bg-white rounded-xl border border-ink/10 p-10 text-center">
              <p className="text-ink/50">No competitions published yet. Check back soon.</p>
            </div>
          )}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
