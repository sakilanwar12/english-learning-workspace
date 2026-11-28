export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, code = "REQUEST_FAILED", status = 0, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

type ApiEnvelope<T> =
  | { success: true; data: T; meta?: unknown }
  | {
      success: false;
      error: { code: string; message: string; details?: unknown };
    };


async function requestEnvelope<T>(
  input: string,
  init?: RequestInit,
): Promise<{ data: T; meta?: unknown }> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON failures are surfaced below.
  }

  if (!response.ok || !body || body.success === false) {
    const message =
      body && body.success === false
        ? body.error.message
        : "The request could not be completed. Please try again.";
    throw new ApiClientError(
      message,
      body && body.success === false ? body.error.code : "REQUEST_FAILED",
      response.status,
      body && body.success === false ? body.error.details : undefined,
    );
  }

  return { data: body.data, meta: body.meta };
}

export async function apiFetch<T>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  const result = await requestEnvelope<T>(input, init);
  return result.data;
}

export async function apiFetchWithMeta<T, M>(
  input: string,
  init?: RequestInit,
): Promise<{ data: T; meta: M }> {
  const result = await requestEnvelope<T>(input, init);
  return { data: result.data, meta: result.meta as M };
}
