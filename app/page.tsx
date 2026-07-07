import Link from "next/link";
import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";
import StatusChip from "@/components/StatusChip";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: competitions } = await supabase
    .from("competitions")
    .select("id, title, slug, status, prize_description")
    .eq("status", "registration_open")
    .order("created_at", { ascending: false })
    .limit(3);

  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />

      {/* HERO — a live scoreboard fragment as the thesis, not a headline block */}
      <section className="mx-auto max-w-5xl px-6 pt-16 pb-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="font-mono text-xs tracking-widest text-mint-dim font-bold mb-4">
              SEASON ENTRIES OPEN NOW
            </p>
            <h1 className="font-display font-black text-5xl sm:text-6xl leading-[0.95] tracking-tight text-ink mb-6">
              Compete.
              <br />
              Rank.
              <br />
              Win.
            </h1>
            <p className="text-lg text-ink/70 max-w-md mb-8 leading-relaxed">
              Timed coding rounds. Live leaderboards. Real elimination. Enter a season,
              climb the board, and prove it under the clock — not in a portfolio.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/competitions"
                className="bg-ink text-paper font-semibold px-6 py-3 rounded-full hover:bg-ink-soft transition"
              >
                Browse competitions
              </Link>
              <Link
                href="/signup"
                className="font-semibold text-ink border-b-2 border-ink/20 hover:border-ink transition pb-0.5"
              >
                Create an account
              </Link>
            </div>
          </div>

          {/* Scoreboard fragment */}
          <div className="bg-ink rounded-2xl p-6 shadow-2xl shadow-ink/20">
            <div className="flex items-center justify-between mb-5">
              <p className="font-mono text-xs text-paper/50 tracking-widest">ROUND 2 · LIVE</p>
              <StatusChip status="live" />
            </div>
            <div className="space-y-1">
              {[
                { rank: 1, name: "K. Uwase", score: 284, state: "qualified" as const },
                { rank: 2, name: "Team Nexus", score: 271, state: "qualified" as const },
                { rank: 3, name: "D. Habimana", score: 266, state: "qualified" as const },
                { rank: 4, name: "A. Mugisha", score: 198, state: "eliminated" as const },
              ].map((row) => (
                <div
                  key={row.rank}
                  className="flex items-center justify-between py-3 border-b border-paper/10 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-paper/40 w-4">{row.rank}</span>
                    <span className="text-paper font-medium">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-paper/70 tabular-nums">
                      {row.score}
                    </span>
                    <StatusChip status={row.state} />
                  </div>
                </div>
              ))}
            </div>
            <p className="font-mono text-[10px] text-paper/30 tracking-wide mt-4">
              ILLUSTRATIVE — REAL LEADERBOARDS UPDATE PER ROUND
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — real sequence, numbering is earned here */}
      <section className="mx-auto max-w-5xl px-6 py-16 border-t border-ink/10">
        <h2 className="font-display font-extrabold text-2xl text-ink mb-10">How a season runs</h2>
        <div className="grid sm:grid-cols-4 gap-8">
          {[
            { n: "01", label: "Register", copy: "Enter solo or bring your team. Pay the entry fee, you're in." },
            { n: "02", label: "Compete", copy: "Fixed-schedule rounds. Everyone gets the same challenges, same clock." },
            { n: "03", label: "Rank", copy: "Submissions are reviewed against a published rubric. No black box." },
            { n: "04", label: "Advance or exit", copy: "Elimination rounds cut the field. The board decides who's left." },
          ].map((step) => (
            <div key={step.n}>
              <p className="font-mono text-xs text-mint-dim font-bold mb-2">{step.n}</p>
              <p className="font-display font-bold text-ink mb-1">{step.label}</p>
              <p className="text-sm text-ink/60 leading-relaxed">{step.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OPEN COMPETITIONS */}
      <section className="mx-auto max-w-5xl px-6 py-16 border-t border-ink/10">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display font-extrabold text-2xl text-ink">Open right now</h2>
          <Link href="/competitions" className="text-sm font-semibold text-ink/60 hover:text-ink transition">
            View all →
          </Link>
        </div>

        {competitions && competitions.length > 0 ? (
          <div className="grid sm:grid-cols-3 gap-5">
            {competitions.map((c) => (
              <Link
                key={c.id}
                href={`/competitions/${c.slug}`}
                className="block bg-white rounded-xl border border-ink/10 p-5 hover:border-ink/30 transition"
              >
                <StatusChip status="open" />
                <p className="font-display font-bold text-lg text-ink mt-3 mb-1">{c.title}</p>
                {c.prize_description && (
                  <p className="text-sm text-ink/50">{c.prize_description}</p>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-ink/10 p-10 text-center">
            <p className="text-ink/50">No competitions open for registration right now.</p>
            <Link href="/signup" className="text-sm font-semibold text-ink mt-2 inline-block">
              Sign up to get notified when the next season opens →
            </Link>
          </div>
        )}
      </section>

      <PublicFooter />
    </div>
  );
}
