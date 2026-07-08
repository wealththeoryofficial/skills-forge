"use client";

import { useState, useRef, useEffect } from "react";

type FlowState = "entering_phone" | "requesting" | "awaiting_approval" | "successful" | "failed";

interface SponsorMomoCheckoutProps {
  dealId: string;
  amountLabel: string;
}

const POLL_INTERVAL_MS = 4000;
const POLL_TIMEOUT_MS = 120_000;

/**
 * Same shape as MomoCheckout, deliberately kept as a separate component
 * rather than generalizing the original — the registration payment flow is
 * live and working, and this avoids any risk of touching it.
 */
export default function SponsorMomoCheckout({ dealId, amountLabel }: SponsorMomoCheckoutProps) {
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<FlowState>("entering_phone");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  function stopPolling() {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }

  async function startPolling(id: string) {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/sponsorship-deals/status?paymentId=${id}`);
        const data = await res.json();

        if (data.status === "successful") {
          stopPolling();
          setState("successful");
        } else if (data.status === "failed" || data.status === "expired") {
          stopPolling();
          setState("failed");
          setErrorMessage(data.reason || "The mobile money request was not approved.");
        }
      } catch {
        // transient — next poll retries
      }
    }, POLL_INTERVAL_MS);

    timeoutRef.current = setTimeout(() => {
      stopPolling();
      setState("failed");
      setErrorMessage("Request timed out. If you approved it on your phone, refresh in a minute.");
    }, POLL_TIMEOUT_MS);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setState("requesting");

    try {
      const res = await fetch("/api/sponsorship-deals/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId, phoneNumber: phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setState("failed");
        setErrorMessage(data.error || "Could not start the payment request.");
        return;
      }

      setPaymentId(data.paymentId);
      setState("awaiting_approval");
      startPolling(data.paymentId);
    } catch {
      setState("failed");
      setErrorMessage("Network error — please try again.");
    }
  }

  function retry() {
    setState("entering_phone");
    setErrorMessage(null);
    setPaymentId(null);
  }

  return (
    <div className="max-w-sm w-full rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-neutral-500 mb-1">Sponsorship amount</p>
      <p className="text-2xl font-semibold mb-6">{amountLabel}</p>

      {state === "entering_phone" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              MTN Mobile Money number
            </label>
            <input
              type="tel"
              required
              placeholder="07XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition"
          >
            Pay with MTN MoMo
          </button>
        </form>
      )}

      {state === "requesting" && <StatusBlock spinner label="Sending payment request…" />}

      {state === "awaiting_approval" && (
        <StatusBlock
          spinner
          label="Check your phone"
          detail="Approve the MTN Mobile Money prompt to complete the sponsorship."
        />
      )}

      {state === "successful" && (
        <StatusBlock
          label="Payment confirmed"
          detail="Your sponsorship is confirmed."
          tone="success"
        />
      )}

      {state === "failed" && (
        <div>
          <StatusBlock label="Payment not completed" detail={errorMessage ?? undefined} tone="error" />
          <button
            onClick={retry}
            className="mt-4 w-full rounded-lg border border-neutral-300 py-2.5 font-medium hover:bg-neutral-50 transition"
          >
            Try again
          </button>
        </div>
      )}

      {paymentId && state === "awaiting_approval" && (
        <p className="mt-3 text-xs text-neutral-400">Reference: {paymentId}</p>
      )}
    </div>
  );
}

function StatusBlock({
  label,
  detail,
  spinner,
  tone,
}: {
  label: string;
  detail?: string;
  spinner?: boolean;
  tone?: "success" | "error";
}) {
  const toneColor =
    tone === "success" ? "text-green-600" : tone === "error" ? "text-red-600" : "text-neutral-900";

  return (
    <div className="flex flex-col items-center text-center py-4">
      {spinner && (
        <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-neutral-200 border-t-indigo-600" />
      )}
      <p className={`font-medium ${toneColor}`}>{label}</p>
      {detail && <p className="mt-1 text-sm text-neutral-500">{detail}</p>}
    </div>
  );
}
