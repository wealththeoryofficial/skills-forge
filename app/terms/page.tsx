import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />
      <section className="mx-auto max-w-2xl px-6 pt-14 pb-20">
        <h1 className="font-display font-black text-4xl text-ink mb-8">Terms of service</h1>
        <div className="space-y-6 text-ink/70 leading-relaxed">
          <p>
            This is placeholder terms-of-service content for Skill Forge, a Space D product.
            Replace this page with reviewed legal terms before accepting real registrations and
            payments — particularly around entry fee refund policy, prize eligibility and
            forfeiture, disqualification grounds, and dispute windows.
          </p>
          <p>
            Areas a real terms document for this product should cover: eligibility and account
            requirements, entry fee and refund policy, competition rules and the admin&apos;s
            authority to disqualify or adjust scores, prize fulfillment (non-cash prizes,
            timelines, and forfeiture conditions), acceptable use and anti-fraud provisions,
            limitation of liability, and dispute resolution.
          </p>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
