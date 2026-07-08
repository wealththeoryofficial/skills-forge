import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let unreadCount = 0;
  let role: string | null = null;

  if (user) {
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("read", false);
    unreadCount = count ?? 0;

    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();
    role = profile?.role ?? null;
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between">
          <Link href="/" className="font-semibold text-neutral-900">
            SKILL FORGE
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium text-neutral-600">
            <Link href="/competitions" className="hover:text-neutral-900 transition">
              Competitions
            </Link>
            <Link href="/dashboard/team" className="hover:text-neutral-900 transition">
              Team
            </Link>
            {role === "school_admin" && (
              <Link href="/dashboard/school" className="hover:text-neutral-900 transition">
                School
              </Link>
            )}
            {role === "sponsor" && (
              <Link href="/dashboard/sponsor" className="hover:text-neutral-900 transition">
                Sponsor
              </Link>
            )}
            {role === "admin" && (
              <Link href="/admin" className="hover:text-neutral-900 transition">
                Admin
              </Link>
            )}
            <Link href="/dashboard/notifications" className="relative hover:text-neutral-900 transition">
              Notifications
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-indigo-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
            <Link href="/dashboard/settings" className="hover:text-neutral-900 transition">
              Settings
            </Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
