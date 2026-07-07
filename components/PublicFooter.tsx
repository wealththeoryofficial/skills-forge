import Link from "next/link";

export default function PublicFooter() {
  return (
    <footer className="border-t border-ink/10 mt-24">
      <div className="mx-auto max-w-5xl px-6 py-10 flex flex-col sm:flex-row justify-between gap-6">
        <div>
          <p className="font-display font-extrabold text-ink">SKILL FORGE</p>
          <p className="text-sm text-ink/50 mt-1">A Space D competition.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/60">
          <Link href="/competitions" className="hover:text-ink transition">
            Competitions
          </Link>
          <Link href="/faq" className="hover:text-ink transition">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-ink transition">
            Contact
          </Link>
          <Link href="/terms" className="hover:text-ink transition">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-ink transition">
            Privacy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
