// Browser-side calls to this site's own booking Route Handlers. Altegio is
// never called from the browser; the partner token stays on the server.

export type BookableService = {
  id: number;
  title: string;
  category_id: number;
  price_min: number;
  price_max: number;
  seance_length?: number | null;
};

export type BookableCategory = { id: number; title: string };

export type BookableTeamMember = { id: number; name: string; specialization?: string };

export type BookableSlot = { time: string; datetime: string; seance_length: number };

export type BookingCatalogue = {
  services: BookableService[];
  categories: BookableCategory[];
};

export class BookingApiError extends Error {}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}) },
  });
  const body = (await response.json().catch(() => null)) as { message?: string } | T | null;
  if (!response.ok) {
    const message = (body as { message?: string } | null)?.message;
    throw new BookingApiError(message ?? "Booking request failed.");
  }
  return body as T;
}

function serviceQuery(serviceId: number) {
  return `service_ids=${serviceId}`;
}

export function fetchCatalogue() {
  return requestJson<BookingCatalogue>("/api/booking/services");
}

export function fetchTeamMembers(serviceId: number) {
  return requestJson<{ teamMembers: BookableTeamMember[] }>(
    `/api/booking/team-members?${serviceQuery(serviceId)}`,
  );
}

export function fetchDates(input: { serviceId: number; staffId: number; from: string; to: string }) {
  const params = new URLSearchParams({
    service_ids: String(input.serviceId),
    staff_id: String(input.staffId),
    date_from: input.from,
    date_to: input.to,
  });
  return requestJson<{ dates: string[] }>(`/api/booking/dates?${params}`);
}

export function fetchSlots(input: { serviceId: number; staffId: number; date: string }) {
  const params = new URLSearchParams({
    service_ids: String(input.serviceId),
    staff_id: String(input.staffId),
    date: input.date,
  });
  return requestJson<{ slots: BookableSlot[] }>(`/api/booking/times?${params}`);
}

export function requestCode(input: { phone: string; fullname: string }) {
  return requestJson<{ sent: boolean }>("/api/booking/verification-code", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createBooking(input: {
  serviceId: number;
  staffId: number;
  datetime: string;
  phone: string;
  fullname: string;
  email: string;
  comment: string;
  code: string;
}) {
  return requestJson<{ booked: boolean; recordId: number }>("/api/booking/appointments", {
    method: "POST",
    body: JSON.stringify({ ...input, serviceIds: [input.serviceId] }),
  });
}
