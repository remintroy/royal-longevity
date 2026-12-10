import { AltegioError } from "./client";
import { AltegioNotConfiguredError } from "./config";
import { BookingValidationError } from "./validation";

// Shared response helpers for the booking Route Handlers. Error messages sent
// to the browser are either our own copy or Altegio's client-facing message;
// the partner token and raw upstream payloads are never returned.

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export function bookingJson(body: unknown, init?: ResponseInit) {
  return Response.json(body, {
    ...init,
    headers: { ...NO_STORE_HEADERS, ...init?.headers },
  });
}

export function bookingErrorResponse(error: unknown) {
  if (error instanceof BookingValidationError) {
    return bookingJson({ message: error.message }, { status: 400 });
  }
  if (error instanceof AltegioNotConfiguredError) {
    return bookingJson(
      { message: "Online booking is not available right now." },
      { status: 503 },
    );
  }
  if (error instanceof AltegioError) {
    const isClientError = error.status >= 400 && error.status < 500;
    if (!isClientError) console.error("Altegio upstream error", error.status, error.code);
    return bookingJson(
      { message: isClientError ? error.message : "Online booking is temporarily unavailable.", code: error.code },
      { status: isClientError ? error.status : 502 },
    );
  }
  console.error("Unexpected booking error", error);
  return bookingJson({ message: "Something went wrong. Please try again." }, { status: 500 });
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BookingValidationError("Request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}
