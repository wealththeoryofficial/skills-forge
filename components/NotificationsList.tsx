"use client";

import { useState } from "react";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
}

const TYPE_LABEL: Record<string, string> = {
  payment_confirmed: "Payment",
  score_posted: "Score",
  round_starting: "Round",
  registration_confirmed: "Registration",
};

export default function NotificationsList({
  initialNotifications,
}: {
  initialNotifications: Notification[];
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // Optimistic update already applied client-side; a failed sync here
      // is non-critical, but we don't want an uncaught rejection.
    }
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
    } catch {
      // same as above — non-critical
    }
  }

  return (
    <div>
      {unreadCount > 0 && (
        <div className="flex justify-end mb-4">
          <button
            onClick={markAllRead}
            className="text-sm text-indigo-600 font-medium hover:text-indigo-700"
          >
            Mark all as read
          </button>
        </div>
      )}

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 overflow-hidden">
        {notifications.map((n) => (
          <li
            key={n.id}
            onClick={() => !n.read && markRead(n.id)}
            className={`px-4 py-4 cursor-pointer transition ${
              n.read ? "bg-white" : "bg-indigo-50 hover:bg-indigo-100"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-neutral-400 uppercase tracking-wide font-medium mb-1">
                  {TYPE_LABEL[n.type] ?? n.type}
                </p>
                <p className="font-medium text-neutral-900">{n.title}</p>
                {n.body && <p className="text-sm text-neutral-500 mt-0.5">{n.body}</p>}
              </div>
              {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 mt-1 shrink-0" />}
            </div>
            <p className="text-xs text-neutral-400 mt-2">
              {new Date(n.created_at).toLocaleString()}
            </p>
          </li>
        ))}
        {notifications.length === 0 && (
          <li className="px-4 py-10 text-center text-neutral-400 text-sm">
            No notifications yet.
          </li>
        )}
      </ul>
    </div>
  );
}
