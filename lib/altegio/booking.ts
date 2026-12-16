import { altegioRequest } from "./client";
import { getAltegioConfig } from "./config";

// Typed wrappers for the Altegio "Online Booking" flow:
// services -> team members -> dates -> times -> SMS code -> record.
// Field names follow the Altegio OpenAPI reference. Team member id 0 means
// "any available team member".

export const ANY_TEAM_MEMBER_ID = 0;

export type AltegioCategory = {
  id: number;
  title: string;
};

export type AltegioService = {
  id: number;
  title: string;
  category_id: number;
  price_min: number;
  price_max: number;
  /** Duration in seconds, present when the lookup is filtered by team member. */
  seance_length?: number | null;
  comment?: string;
  active?: number;
};

export type AltegioTeamMember = {
  id: number;
  name: string;
  specialization?: string;
  bookable: boolean;
  avatar?: string;
};

export type AltegioTimeSlot = {
  /** Local time, HH:MM. */
  time: string;
  /** ISO 8601 start time; sent back unchanged when booking. */
  datetime: string;
  seance_length: number;
  sum_length: number;
};

export type AltegioRecordReference = {
  record_id: number;
  record_hash: string;
};

type ServicesResponse = {
  services?: AltegioService[];
  category?: AltegioCategory[];
};

type DatesResponse = {
  booking_dates?: string[];
};

export async function fetchBookableServices() {
  const { locationId } = getAltegioConfig();
  const data = await altegioRequest<ServicesResponse>(
    `/book_services/${locationId}`,
    { query: { without_seances: 1 } },
  );
  return {
    services: (data?.services ?? []).filter((service) => service.active !== 0),
    categories: data?.category ?? [],
  };
}

export async function fetchTeamMembers(serviceIds: number[]) {
  const { locationId } = getAltegioConfig();
  const data = await altegioRequest<AltegioTeamMember[]>(
    `/book_staff/${locationId}`,
    { query: { "service_ids[]": serviceIds } },
  );
  return (data ?? []).filter((member) => member.bookable);
}

export async function fetchAvailableDates(input: {
  serviceIds: number[];
  staffId: number;
  dateFrom: string;
  dateTo: string;
}) {
  const { locationId } = getAltegioConfig();
  const data = await altegioRequest<DatesResponse>(
    `/book_dates/${locationId}`,
    {
      query: {
        "service_ids[]": input.serviceIds,
        staff_id: input.staffId,
        date_from: input.dateFrom,
        date_to: input.dateTo,
      },
    },
  );
  return data?.booking_dates ?? [];
}

export async function fetchAvailableTimes(input: {
  serviceIds: number[];
  staffId: number;
  date: string;
}) {
  const { locationId } = getAltegioConfig();
  const data = await altegioRequest<AltegioTimeSlot[]>(
    `/book_times/${locationId}/${input.staffId}/${input.date}`,
    { query: { "service_ids[]": input.serviceIds } },
  );
  return data ?? [];
}

/** Sends an SMS verification code. Altegio returns no code in the response. */
export async function requestVerificationCode(input: {
  phone: string;
  fullname: string;
}) {
  const { locationId } = getAltegioConfig();
  // The OpenAPI reference names this body field "fulname" (sic).
  await altegioRequest(`/book_code/${locationId}`, {
    method: "POST",
    body: { phone: input.phone, fulname: input.fullname },
  });
}

export type CreateAppointmentInput = {
  serviceIds: number[];
  staffId: number;
  /** Slot datetime exactly as returned by fetchAvailableTimes. */
  datetime: string;
  phone: string;
  fullname: string;
  email?: string;
  comment?: string;
  /** SMS code, required when the location enables phone confirmation. */
  code?: string;
};

export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<AltegioRecordReference> {
  const { locationId } = getAltegioConfig();
  const data = await altegioRequest<AltegioRecordReference[]>(
    `/book_record/${locationId}`,
    {
      method: "POST",
      body: {
        phone: input.phone,
        fullname: input.fullname,
        email: input.email || undefined,
        comment: input.comment || undefined,
        code: input.code ? Number(input.code) : undefined,
        appointments: [
          {
            id: 1,
            staff_id: input.staffId,
            datetime: input.datetime,
            services: input.serviceIds,
          },
        ],
      },
    },
  );
  const record = data?.[0];
  if (!record?.record_id) {
    throw new Error("Altegio did not return a booking reference.");
  }
  return { record_id: record.record_id, record_hash: record.record_hash };
}
