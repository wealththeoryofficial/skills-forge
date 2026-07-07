// MTN MoMo Collections API client (Rwanda)
// Sandbox: https://sandbox.momodeveloper.mtn.com
// Production: https://momoapi.mtn.co.rw
//
// Flow is ASYNC. Steps:
//   1. getAccessToken()          -> OAuth-style bearer token (short-lived, cache it)
//   2. requestToPay()            -> initiates the payment, returns immediately with 202
//   3. checkTransactionStatus()  -> poll this (or await a callback) to learn PENDING/SUCCESSFUL/FAILED
//
// Never mark a registration "confirmed" off the requestToPay() response alone —
// that call only means "the request was accepted," not "the user paid."

const MOMO_BASE_URL =
  process.env.MOMO_ENV === "production"
    ? "https://momoapi.mtn.co.rw"
    : "https://sandbox.momodeveloper.mtn.com";

const MOMO_SUBSCRIPTION_KEY = process.env.MOMO_SUBSCRIPTION_KEY!;
const MOMO_API_USER = process.env.MOMO_API_USER!;
const MOMO_API_KEY = process.env.MOMO_API_KEY!;
const MOMO_TARGET_ENVIRONMENT = process.env.MOMO_ENV === "production" ? "mtnrwanda" : "sandbox";

interface MomoAccessToken {
  access_token: string;
  expires_in: number;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const credentials = Buffer.from(`${MOMO_API_USER}:${MOMO_API_KEY}`).toString("base64");

  const res = await fetch(`${MOMO_BASE_URL}/collection/token/`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Ocp-Apim-Subscription-Key": MOMO_SUBSCRIPTION_KEY,
    },
  });

  if (!res.ok) {
    throw new Error(`MoMo auth failed: ${res.status} ${await res.text()}`);
  }

  const data: MomoAccessToken = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000, // refresh 1 min early
  };
  return data.access_token;
}

export interface RequestToPayParams {
  referenceId: string; // UUID you generate — this becomes payments.provider_reference
  amount: string; // decimal string, e.g. "5000" (RWF has no minor unit in MoMo)
  payerMsisdn: string; // format: 2507XXXXXXXX, no "+"
  payerMessage: string;
  payeeNote: string;
}

/**
 * Initiates a Request to Pay. Returns nothing on success (202 Accepted) —
 * the referenceId is what you use to poll status afterward.
 */
export async function requestToPay(params: RequestToPayParams): Promise<void> {
  const token = await getAccessToken();

  const res = await fetch(`${MOMO_BASE_URL}/collection/v1_0/requesttopay`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Ocp-Apim-Subscription-Key": MOMO_SUBSCRIPTION_KEY,
      "X-Reference-Id": params.referenceId,
      "X-Target-Environment": MOMO_TARGET_ENVIRONMENT,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amount,
      currency: "RWF",
      externalId: params.referenceId,
      payer: {
        partyIdType: "MSISDN",
        partyId: params.payerMsisdn,
      },
      payerMessage: params.payerMessage,
      payeeNote: params.payeeNote,
    }),
  });

  if (res.status !== 202) {
    throw new Error(`MoMo requestToPay failed: ${res.status} ${await res.text()}`);
  }
}

export type MomoTransactionStatus = "PENDING" | "SUCCESSFUL" | "FAILED";

export interface MomoStatusResponse {
  status: MomoTransactionStatus;
  financialTransactionId?: string;
  reason?: string; // present when FAILED
}

/**
 * Polls the status of a previously-initiated Request to Pay.
 * Call this on an interval (e.g. every 3-5s, up to a timeout) from the
 * /api/payments/status route — do not block the initial checkout request on it.
 */
export async function checkTransactionStatus(referenceId: string): Promise<MomoStatusResponse> {
  const token = await getAccessToken();

  const res = await fetch(`${MOMO_BASE_URL}/collection/v1_0/requesttopay/${referenceId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Ocp-Apim-Subscription-Key": MOMO_SUBSCRIPTION_KEY,
      "X-Target-Environment": MOMO_TARGET_ENVIRONMENT,
    },
  });

  if (!res.ok) {
    throw new Error(`MoMo status check failed: ${res.status} ${await res.text()}`);
  }

  return res.json();
}
