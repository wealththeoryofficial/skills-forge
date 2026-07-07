import Link from "next/link";
import { notFound } from "next/navigation";
import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";
import StatusChip from "@/components/StatusChip";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const STATUS_CHIP: Record<string, "open" | "live" | "locked"> = {
  registration_open: "open",
  registration_closed: "locked",
  in_progress: "live",
  completed: "locked",
  archived: "locked",
};

export default async function CompetitionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!competition) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const registrationOpen = competition.status === "registration_open";

  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />

      <section className="mx-auto max-w-3xl px-6 pt-14 pb-10">
        <StatusChip status={STATUS_CHIP[competition.status] ?? "locked"} />
        <h1 className="font-display font-black text-4xl sm:text-5xl text-ink mt-4 mb-4 leading-tight">
          {competition.title}
        </h1>
        {competition.description && (
          <p className="text-lg text-ink/70 max-w-xl leading-relaxed">{competition.description}</p>
        )}
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-10">
        <div className="grid sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-white rounded-xl border border-ink/10 p-5">
            <p className="text-xs text-ink/40 uppercase tracking-wide mb-1">Format</p>
            <p className="font-display font-bold text-ink">
              {competition.format === "both" ? "Individual + Team" : competition.format}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-ink/10 p-5">
            <p className="text-xs text-ink/40 uppercase tracking-wide mb-1">Entry fee</p>
            <p className="font-display font-bold text-ink font-mono">
              {(competition.entry_fee_individual_cents / 100).toLocaleString()} RWF
              {competition.format !== "individual" && (
                <span className="block text-sm text-ink/50 font-body font-normal mt-0.5">
                  {(competition.entry_fee_team_cents / 100).toLocaleString()} RWF / team
                </span>
              )}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-ink/10 p-5">
            <p className="text-xs text-ink/40 uppercase tracking-wide mb-1">Prize</p>
            <p className="font-display font-bold text-ink text-sm leading-snug">
              {competition.prize_description || "To be announced"}
            </p>
          </div>
        </div>

        {registrationOpen ? (
          <div className="flex flex-wrap gap-4 mb-14">
            {(competition.format === "individual" || competition.format === "both") && (
              <Link
                href={
                  user
                    ? `/dashboard/competitions/${competition.id}/pay`
                    : `/login?next=/dashboard/competitions/${competition.id}/pay`
                }
                className="bg-ink text-paper font-semibold px-6 py-3 rounded-full hover:bg-ink-soft transition"
              >
                Register as individual
              </Link>
            )}
            {(competition.format === "team" || competition.format === "both") && (
              <Link
                href={
                  user
                    ? `/dashboard/team/register/${competition.id}`
                    : `/login?next=/dashboard/team/register/${competition.id}`
                }
                className="border-2 border-ink text-ink font-semibold px-6 py-3 rounded-full hover:bg-ink hover:text-paper transition"
              >
                Register a team
              </Link>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-ink/10 p-6 mb-14">
            <p className="text-ink/60">
              Registration for this season is currently{" "}
              {competition.status === "in_progress" ? "closed — the season is underway" : "closed"}.
            </p>
          </div>
        )}

        {competition.rules_text && (
          <div className="border-t border-ink/10 pt-10">
            <h2 className="font-display font-extrabold text-xl text-ink mb-4">Rules & scoring</h2>
            <p className="text-ink/70 leading-relaxed whitespace-pre-wrap">
              {competition.rules_text}
            </p>
            <Link
              href={`/competitions/${slug}/rules`}
              className="inline-block mt-4 text-sm font-semibold text-ink/60 hover:text-ink transition"
            >
              Full rules & tiebreak policy →
            </Link>
          </div>
        )}
      </section>

      <PublicFooter />
    </div>
  );
}
