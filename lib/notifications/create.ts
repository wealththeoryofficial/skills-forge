import { createAdminClient } from "@/lib/supabase/server";

export type NotificationType =
  | "payment_confirmed"
  | "score_posted"
  | "round_starting"
  | "registration_confirmed";

/**
 * Creates a notification for a user. Never throws — a failed notification
 * write should not break the calling flow (e.g. a payment confirmation
 * should still succeed even if the notification insert fails).
 */
export async function notifyUser(
  userId: string,
  type: NotificationType,
  title: string,
  body?: string
): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("notifications").insert({
      user_id: userId,
      type,
      title,
      body: body ?? null,
    });
  } catch {
    // Deliberately swallowed — notifications are best-effort, not critical path.
  }
}
