import { notFound } from "next/navigation";
import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function RulesPage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("title, rules_text")
    .eq("slug", slug)
    .single();

  if (!competition) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />
      <section className="mx-auto max-w-2xl px-6 pt-14 pb-20">
        <p className="font-mono text-xs tracking-widest text-mint-dim font-bold mb-3">
          {competition.title.toUpperCase()}
        </p>
        <h1 className="font-display font-black text-4xl text-ink mb-8">Rules & scoring</h1>

        {competition.rules_text ? (
          <p className="text-ink/70 leading-relaxed whitespace-pre-wrap">
            {competition.rules_text}
          </p>
        ) : (
          <p className="text-ink/50">Rules haven&apos;t been published for this competition yet.</p>
        )}

        <div className="mt-12 pt-8 border-t border-ink/10">
          <p className="text-sm text-ink/50 leading-relaxed">
            All submissions are reviewed manually against the published rubric for each
            challenge. Ties are broken by the earliest final submission time within a round.
            Scoring is never based on chance.
          </p>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
