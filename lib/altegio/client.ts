import { getAltegioConfig } from "./config";

// Altegio v2 responses use this envelope: { success, data, meta }.
const ACCEPT_HEADER = "application/vnd.api.v2+json";
const REQUEST_TIMEOUT_MS = 10_000;

export type AltegioErrorDetail = {
  code?: number | string;
  message?: string;
};

export class AltegioError extends Error {
  readonly status: number;
  readonly code: number | string | null;
  readonly details: AltegioErrorDetail[];

  constructor(
    message: string,
    status: number,
    code: number | string | null = null,
    details: AltegioErrorDetail[] = [],
  ) {
    super(message);
    this.name = "AltegioError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type QueryValue = string | number | boolean | undefined | (string | number)[];

type AltegioRequestOptions = {
  method?: "GET" | "POST";
  /** Array values repeat the key, so use keys such as "service_ids[]". */
  query?: Record<string, QueryValue>;
  body?: unknown;
};

type AltegioEnvelope<T> = {
  success?: boolean;
  data?: T;
  meta?: {
    message?: string;
    error_code?: number | string;
    errors?: AltegioErrorDetail[];
  } | unknown[];
};

function buildUrl(apiBase: string, path: string, query: AltegioRequestOptions["query"]) {
  const url = new URL(`${apiBase}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) url.searchParams.append(key, String(item));
  }
  return url;
}

/**
 * Calls the Altegio API with the partner token. Server-only: call it from
 * Route Handlers, never from Client Components.
 */
export async function altegioRequest<T>(
  path: string,
  options: AltegioRequestOptions = {},
): Promise<T | null> {
  const { apiBase, partnerToken } = getAltegioConfig();
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Accept: ACCEPT_HEADER,
    Authorization: `Bearer ${partnerToken}`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(buildUrl(apiBase, path, options.query), {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  // Some successful writes (e.g. book_check) answer 201 with an empty body.
  const envelope = (await response.json().catch(() => null)) as
    | AltegioEnvelope<T>
    | null;
  const meta = envelope?.meta && !Array.isArray(envelope.meta) ? envelope.meta : undefined;

  if (!response.ok || envelope?.success === false) {
    throw new AltegioError(
      meta?.message ?? `Altegio request failed with status ${response.status}.`,
      response.status,
      meta?.error_code ?? null,
      meta?.errors ?? [],
    );
  }

  return envelope?.data ?? null;
}
