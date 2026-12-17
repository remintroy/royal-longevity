import type { BookableService, BookableSlot } from "./api";

export const SPECIALIST_ANY_ID = 0;

export type BookingSpecialist = { id: number; name: string };

/** Choices made so far in the online booking flow. */
export type BookingSelection = {
  service?: BookableService;
  specialist?: BookingSpecialist;
  /** Calendar date as YYYY-MM-DD. */
  date?: string;
  slot?: BookableSlot;
};

export type BookingStep = "service" | "specialist" | "datetime" | "details";

export const BOOKING_STEP_ORDER: BookingStep[] = [
  "service",
  "specialist",
  "datetime",
  "details",
];

/**
 * Altegio "parallel" packages (e.g. manicure and pedicure at the same time)
 * are booked with any team member, and Altegio assigns the people itself.
 */
export function isParallelPackage(service: BookableService) {
  return service.composite_details?.type === "parallel";
}

/**
 * Altegio "sequential" packages need different people one after another. The
 * online form cannot book them yet, so guests are sent to WhatsApp.
 */
export function isSequentialPackage(service: BookableService) {
  return service.composite_details?.type === "sequential_multi";
}
