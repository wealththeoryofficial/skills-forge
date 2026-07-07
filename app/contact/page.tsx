import PublicNav from "@/components/PublicNav";
import PublicFooter from "@/components/PublicFooter";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-paper">
      <PublicNav />
      <section className="mx-auto max-w-xl px-6 pt-14 pb-20">
        <h1 className="font-display font-black text-4xl text-ink mb-6">Contact</h1>
        <p className="text-ink/70 leading-relaxed mb-8">
          Questions about a competition, a payment, or something else — reach out and we&apos;ll
          get back to you.
        </p>
        <div className="bg-white rounded-xl border border-ink/10 p-6">
          <p className="text-xs text-ink/40 uppercase tracking-wide mb-1">Email</p>
          <a href="mailto:hello@spaced.rw" className="font-display font-bold text-ink">
            hello@spaced.rw
          </a>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
