// Input validation for booking Route Handlers. Anything that reaches Altegio
// passes through here first, so malformed requests fail with a 400.

export class BookingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

const MAX_SERVICES = 10;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;
const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;
const CODE_PATTERN = /^\d{4,6}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireString(value: unknown, label: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim()) {
    throw new BookingValidationError(`${label} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new BookingValidationError(`${label} is too long.`);
  }
  return trimmed;
}

function optionalString(value: unknown, label: string, maxLength: number) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new BookingValidationError(`${label} is invalid.`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength) throw new BookingValidationError(`${label} is too long.`);
  return trimmed || undefined;
}

function toPositiveInteger(value: unknown, label: string) {
  const number = typeof value === "string" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isSafeInteger(number) || number <= 0) {
    throw new BookingValidationError(`${label} is invalid.`);
  }
  return number;
}

export function parseServiceIds(values: string[]) {
  if (values.length === 0 || values.length > MAX_SERVICES) {
    throw new BookingValidationError("Choose between 1 and 10 services.");
  }
  return values.map((value) => toPositiveInteger(value, "Service"));
}

export function parseStaffId(value: string | null) {
  if (value === null || value === "") return 0;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new BookingValidationError("Team member is invalid.");
  }
  return number;
}

export function parseDate(value: string | null, label = "Date") {
  if (!value || !DATE_PATTERN.test(value) || Number.isNaN(Date.parse(value))) {
    throw new BookingValidationError(`${label} must be YYYY-MM-DD.`);
  }
  return value;
}

export function parseDateTime(value: unknown) {
  if (typeof value !== "string" || !DATETIME_PATTERN.test(value) || Number.isNaN(Date.parse(value))) {
    throw new BookingValidationError("Appointment time is invalid.");
  }
  return value;
}

export function parsePhone(value: unknown) {
  const normalized = requireString(value, "Phone number", 20).replace(/[\s()-]/g, "");
  if (!PHONE_PATTERN.test(normalized)) {
    throw new BookingValidationError("Enter your phone number in international format.");
  }
  return normalized;
}

export function parseFullName(value: unknown) {
  return requireString(value, "Full name", 100);
}

export function parseEmail(value: unknown) {
  const email = optionalString(value, "Email", 120);
  if (email && !EMAIL_PATTERN.test(email)) {
    throw new BookingValidationError("Enter a valid email address.");
  }
  return email;
}

export function parseComment(value: unknown) {
  return optionalString(value, "Comment", 1000);
}

export function parseVerificationCode(value: unknown) {
  const code = requireString(value, "Verification code", 6);
  if (!CODE_PATTERN.test(code)) {
    throw new BookingValidationError("Enter the verification code from the SMS.");
  }
  return code;
}
