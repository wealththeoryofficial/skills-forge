import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";

const FAQS = [
  {
    q: "How is scoring decided?",
    a: "Every submission is reviewed by an admin against a rubric published before the round starts. Scores and rubric breakdowns are visible to you once reviewed. Ties are broken by earliest final submission time — never by chance.",
  },
  {
    q: "Can I compete as a team?",
    a: "Yes, if the competition format allows it. One person creates the team and becomes captain; the captain manages the roster and pays the team entry fee.",
  },
  {
    q: "What do I win?",
    a: "Prizes are non-cash — credits, merch, or certificates, depending on the season. Check the competition's detail page for what's on offer.",
  },
  {
    q: "How do I pay the entry fee?",
    a: "Entry fees are collected via MTN Mobile Money. You'll get a payment request on your phone to approve after registering.",
  },
  {
    q: "What happens if I miss the round deadline?",
    a: "Submissions made after a round's end time are recorded but flagged as late. Whether a late submission is scored is up to the competition's published rules.",
  },
  {
    q: "Can I resubmit?",
    a: "Yes, until the round locks. Resubmitting replaces your previous answer for that challenge.",
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />
      <section className="mx-auto max-w-2xl px-6 pt-14 pb-20">
        <h1 className="font-display font-black text-4xl text-ink mb-10">FAQ</h1>
        <div className="space-y-8">
          {FAQS.map((item) => (
            <div key={item.q}>
              <p className="font-display font-bold text-ink mb-2">{item.q}</p>
              <p className="text-ink/60 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
