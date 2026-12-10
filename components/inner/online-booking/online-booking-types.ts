import type { BookableService, BookableSlot } from "./api";

export const SPECIALIST_ANY_ID = 0;

export type BookingSpecialist = { id: number; name: string };

/** Choices made so far in the online booking flow. */
export type BookingSelection = {
  service?: BookableService;
  specialist?: BookingSpecialist;
  date?: string;
  slot?: BookableSlot;
};

export type BookingStep = "service" | "specialist" | "date" | "time" | "details";

export const BOOKING_STEP_ORDER: BookingStep[] = [
  "service",
  "specialist",
  "date",
  "time",
  "details",
];
