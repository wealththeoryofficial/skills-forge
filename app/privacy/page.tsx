import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />
      <section className="mx-auto max-w-2xl px-6 pt-14 pb-20">
        <h1 className="font-display font-black text-4xl text-ink mb-8">Privacy policy</h1>
        <div className="space-y-6 text-ink/70 leading-relaxed">
          <p>
            This is placeholder privacy content for Skill Forge. Replace this page with a
            reviewed policy before accepting real registrations — especially given that the
            platform collects phone numbers for payment, competition submissions, and (if minors
            ever participate) will need explicit guardian-consent language.
          </p>
          <p>
            Areas a real privacy policy for this product should cover: what&apos;s collected
            (email, phone, submissions, payment references), how MTN Mobile Money payment data is
            handled, data retention for audit/dispute purposes, third-party processors involved,
            and — if applicable — how consent for minors is obtained and recorded.
          </p>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
