import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";

export default async function PublicNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="border-b border-ink/10">
      <div className="mx-auto max-w-5xl px-6 py-5 flex items-center justify-between">
        <Link href="/" className="font-display font-extrabold text-lg tracking-tight text-ink">
          SKILL FORGE
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink/70">
          <Link href="/competitions" className="hover:text-ink transition">
            Competitions
          </Link>
          <Link href="/faq" className="hover:text-ink transition">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-ink transition">
            Contact
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-ink/70 hover:text-ink transition hidden sm:block"
              >
                Dashboard
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-ink/70 hover:text-ink transition hidden sm:block"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="text-sm font-semibold bg-ink text-paper px-4 py-2 rounded-full hover:bg-ink-soft transition"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
