import assert from "node:assert/strict";
import test from "node:test";
import { AltegioError, altegioRequest } from "../lib/altegio/client";
import { requestVerificationCode } from "../lib/altegio/booking";
import { isAltegioConfigured } from "../lib/altegio/config";
import {
  BookingValidationError,
  parseDate,
  parseEmail,
  parsePhone,
  parseServiceIds,
  parseStaffId,
  parseVerificationCode,
} from "../lib/altegio/validation";

const ORIGINAL_ENV = { ...process.env };

function withEnv(values: Record<string, string | undefined>, run: () => Promise<void> | void) {
  return async () => {
    process.env = { ...ORIGINAL_ENV, ...values };
    try {
      await run();
    } finally {
      process.env = { ...ORIGINAL_ENV };
    }
  };
}

test("Altegio is only enabled when both token and location are configured", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "token", ALTEGIO_LOCATION_ID: "1489627" },
  () => assert.equal(isAltegioConfigured(), true),
));

test("missing token or invalid location leaves online booking disabled", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "", ALTEGIO_LOCATION_ID: "1489627" },
  () => assert.equal(isAltegioConfigured(), false),
));

test("location id must be a positive integer", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "token", ALTEGIO_LOCATION_ID: "12abc" },
  () => assert.equal(isAltegioConfigured(), false),
));

test("client sends the partner token, Accept header and repeated array query keys", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "secret-partner", ALTEGIO_LOCATION_ID: "42", ALTEGIO_API_BASE: "https://example.test/api/v1/" },
  async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return Response.json({ success: true, data: [1], meta: [] });
    }) as typeof fetch;
    try {
      const data = await altegioRequest<number[]>("/book_staff/42", {
        query: { "service_ids[]": [7, 8], staff_id: 0 },
      });
      assert.deepEqual(data, [1]);
      assert.equal(calls[0].url, "https://example.test/api/v1/book_staff/42?service_ids%5B%5D=7&service_ids%5B%5D=8&staff_id=0");
      const headers = calls[0].init.headers as Record<string, string>;
      assert.equal(headers.Authorization, "Bearer secret-partner");
      assert.equal(headers.Accept, "application/vnd.api.v2+json");
      assert.equal(headers["Content-Type"], undefined);
    } finally {
      globalThis.fetch = originalFetch;
    }
  },
));

test("client surfaces Altegio's envelope message and error code without the token", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "secret-partner", ALTEGIO_LOCATION_ID: "42" },
  async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      Response.json(
        { success: false, data: null, meta: { message: "Slot taken", error_code: 433 } },
        { status: 422 },
      )) as typeof fetch;
    try {
      await assert.rejects(
        altegioRequest("/book_record/42", { method: "POST", body: {} }),
        (error: unknown) =>
          error instanceof AltegioError &&
          error.status === 422 &&
          error.code === 433 &&
          error.message === "Slot taken" &&
          !error.message.includes("secret-partner"),
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  },
));

test("empty 201 responses resolve to null", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "secret-partner", ALTEGIO_LOCATION_ID: "42" },
  async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(null, { status: 201 })) as typeof fetch;
    try {
      assert.equal(await altegioRequest("/book_check/42", { method: "POST", body: {} }), null);
    } finally {
      globalThis.fetch = originalFetch;
    }
  },
));

test("service ids and staff ids are validated", () => {
  assert.deepEqual(parseServiceIds(["12", "34"]), [12, 34]);
  assert.throws(() => parseServiceIds([]), BookingValidationError);
  assert.throws(() => parseServiceIds(["abc"]), BookingValidationError);
  assert.throws(() => parseServiceIds(Array.from({ length: 11 }, (_, index) => String(index + 1))), BookingValidationError);
  assert.equal(parseStaffId(null), 0);
  assert.equal(parseStaffId("5"), 5);
  assert.throws(() => parseStaffId("-1"), BookingValidationError);
});

test("dates must be calendar dates", () => {
  assert.equal(parseDate("2026-12-31"), "2026-12-31");
  assert.throws(() => parseDate("2026-13-01"), BookingValidationError);
  assert.throws(() => parseDate("31/12/2026"), BookingValidationError);
});

test("phone numbers must be in international format", () => {
  assert.equal(parsePhone("+971 50 123 4567"), "+971501234567");
  assert.throws(() => parsePhone("0501234567"), BookingValidationError);
});

test("optional email and SMS code are validated when present", () => {
  assert.equal(parseEmail(""), undefined);
  assert.throws(() => parseEmail("not-an-email"), BookingValidationError);
  assert.equal(parseVerificationCode("0042"), "0042");
  assert.throws(() => parseVerificationCode("12"), BookingValidationError);
});

test("verification code request uses the field name from the Altegio OpenAPI reference", withEnv(
  { ALTEGIO_PARTNER_TOKEN: "secret-partner", ALTEGIO_LOCATION_ID: "42", ALTEGIO_API_BASE: "https://example.test/api/v1" },
  async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(null, { status: 201 });
    }) as typeof fetch;
    try {
      await requestVerificationCode({ phone: "+971501234567", fullname: "Test Client" });
      assert.equal(calls[0].url, "https://example.test/api/v1/book_code/42");
      assert.equal(calls[0].init.method, "POST");
      assert.deepEqual(JSON.parse(String(calls[0].init.body)), { phone: "+971501234567", fulname: "Test Client" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  },
));
