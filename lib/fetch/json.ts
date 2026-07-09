/**
 * Wraps fetch + JSON parsing so callers can't accidentally hit the bug where
 * an unexpected server response (a 500 HTML error page, a network failure,
 * a timeout) throws inside res.json() and — if the caller has no try/catch —
 * leaves a loading spinner stuck forever, since setLoading(false) is never
 * reached.
 *
 * Always resolves to a result object; never throws. Callers check `ok`.
 */
export interface FetchJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

export async function fetchJson<T = Record<string, unknown>>(
  input: string,
  init?: RequestInit
): Promise<FetchJsonResult<T>> {
  let res: Response;

  try {
    res = await fetch(input, init);
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Network error — check your connection and try again.",
    };
  }

  let data: T | null = null;
  try {
    data = await res.json();
  } catch {
    return {
      ok: false,
      status: res.status,
      data: null,
      error: `Server returned an unexpected response (status ${res.status}). Check the server logs for the actual error.`,
    };
  }

  if (!res.ok) {
    const errorMessage =
      data && typeof data === "object" && "error" in data
        ? String((data as Record<string, unknown>).error)
        : `Request failed (status ${res.status})`;
    return { ok: false, status: res.status, data, error: errorMessage };
  }

  return { ok: true, status: res.status, data, error: null };
}
