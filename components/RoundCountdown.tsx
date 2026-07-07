"use client";

import { useEffect, useState } from "react";

function formatDuration(ms: number): string {
  if (ms <= 0) return "0s";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export default function RoundCountdown({
  startsAt,
  endsAt,
  status,
}: {
  startsAt: string;
  endsAt: string;
  status: string;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const start = new Date(startsAt);
  const end = new Date(endsAt);

  const locked = status === "locked" || status === "scored" || status === "finalized";

  if (locked) {
    return (
      <div className="rounded-xl bg-neutral-900 text-white px-5 py-4">
        <p className="text-sm text-neutral-400">Round status</p>
        <p className="text-lg font-semibold capitalize">{status}</p>
        <p className="text-sm text-neutral-400 mt-1">Submissions are closed.</p>
      </div>
    );
  }

  if (now < start) {
    const msUntilStart = start.getTime() - now.getTime();
    return (
      <div className="rounded-xl bg-neutral-900 text-white px-5 py-4">
        <p className="text-sm text-neutral-400">Starts in</p>
        <p className="text-2xl font-semibold tabular-nums">{formatDuration(msUntilStart)}</p>
      </div>
    );
  }

  if (now >= start && now < end) {
    const msUntilEnd = end.getTime() - now.getTime();
    return (
      <div className="rounded-xl bg-indigo-600 text-white px-5 py-4">
        <p className="text-sm text-indigo-100">Round is live — time remaining</p>
        <p className="text-2xl font-semibold tabular-nums">{formatDuration(msUntilEnd)}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-neutral-900 text-white px-5 py-4">
      <p className="text-sm text-neutral-400">Round status</p>
      <p className="text-lg font-semibold">Time's up — awaiting review</p>
    </div>
  );
}
