import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileForm from "@/components/ProfileForm";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/settings");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("display_name, email, phone, email_verified, phone_verified")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Profile & settings</h1>
      <p className="text-neutral-500 mb-8">{profile?.email}</p>

      <ProfileForm
        initialDisplayName={profile?.display_name ?? ""}
        initialPhone={profile?.phone ?? ""}
      />

      <div className="mt-10 pt-8 border-t border-neutral-200">
        <a href="/reset-password" className="text-sm text-indigo-600 font-medium">
          Change password →
        </a>
      </div>
    </div>
  );
}
