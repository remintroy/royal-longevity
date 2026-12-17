"use client";

import { ChevronDown } from "lucide-react";
import type { Language } from "@/data/site";
import { enquiryLocales } from "@/data/inner/enquiry-controls";
import { onlineBookingCurrency, onlineBookingUi, onlineBookingWindowDays } from "@/data/inner/online-booking";
import { cn } from "@/lib/utils";
import {
  fetchCatalogue,
  fetchDates,
  fetchSlots,
  fetchTeamMembers,
  type BookableService,
  type BookableSlot,
  type BookableTeamMember,
  type BookingCatalogue,
} from "./api";
import {
  isSequentialPackage,
  SPECIALIST_ANY_ID,
  type BookingSpecialist,
} from "./online-booking-types";
import { AvailabilityCalendar } from "./availability-calendar";
import { BOOKING_CACHE_MS, useBookingData, type BookingDataState } from "./use-booking-data";

/** Every step body reserves this height, so loading and results never change the page height. */
const STEP_BODY_CLASS = "min-h-64";

/** Fixed-size placeholders. They are static, with no motion, so they are calm under reduced motion too. */
function Placeholders({ lang, count, shape }: { lang: Language; count: number; shape: "row" | "chip" }) {
  return (
    <>
      <div className={cn("grid gap-3", shape === "chip" && "grid-cols-3")} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <span
            key={index}
            className={cn(
              "block w-full bg-ivory/70",
              shape === "row" ? "h-14 rounded-2xl" : "h-11 rounded-full",
            )}
          />
        ))}
      </div>
      <span className="sr-only" role="status">
        {onlineBookingUi.loading[lang]}
      </span>
    </>
  );
}

function ErrorBlock({ lang, onRetry }: { lang: Language; onRetry: () => void }) {
  return (
    <div className="grid content-start justify-items-center gap-3 py-6 text-center text-sm text-espresso/75">
      <p role="alert">{onlineBookingUi.loadFailed[lang]}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-full border border-border px-5 text-espresso hover:bg-ivory focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
      >
        {onlineBookingUi.retry[lang]}
      </button>
    </div>
  );
}

/** Renders a loaded list, or its placeholder or error, inside the reserved step body. */
function StepBody<T>({
  lang,
  state,
  onRetry,
  placeholderCount,
  children,
}: {
  lang: Language;
  state: BookingDataState<T>;
  onRetry: () => void;
  placeholderCount: number;
  children: (data: T) => React.ReactNode;
}) {
  return (
    <div className={STEP_BODY_CLASS}>
      {state.status === "loading" ? <Placeholders lang={lang} count={placeholderCount} shape="row" /> : null}
      {state.status === "error" ? <ErrorBlock lang={lang} onRetry={onRetry} /> : null}
      {state.status === "ready" ? children(state.data) : null}
    </div>
  );
}

/** A selectable row. Touch target is at least 44px tall. */
export function OptionButton({
  children,
  onSelect,
  selected = false,
  disabled = false,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start text-sm text-espresso transition-colors focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
        disabled
          ? "cursor-not-allowed border-border bg-ivory/40 text-espresso/50"
          : "hover:bg-ivory",
        !disabled && (selected ? "border-espresso bg-ivory" : "border-border bg-white"),
      )}
    >
      {children}
    </button>
  );
}

export function ServiceStep({
  lang,
  selectedServiceId,
  onSelect,
}: {
  lang: Language;
  selectedServiceId?: number;
  onSelect: (service: BookableService) => void;
}) {
  const { state, retry } = useBookingData("catalogue", BOOKING_CACHE_MS.catalogue, fetchCatalogue);
  return (
    <StepBody lang={lang} state={state} onRetry={retry} placeholderCount={4}>
      {(catalogue: BookingCatalogue) => (
        <ServiceList
          lang={lang}
          catalogue={catalogue}
          selectedServiceId={selectedServiceId}
          onSelect={onSelect}
        />
      )}
    </StepBody>
  );
}

function ServiceList({
  lang,
  catalogue,
  selectedServiceId,
  onSelect,
}: {
  lang: Language;
  catalogue: BookingCatalogue;
  selectedServiceId?: number;
  onSelect: (service: BookableService) => void;
}) {
  const priceFormat = new Intl.NumberFormat(enquiryLocales[lang]);
  return (
    <div className="grid gap-3">
      {catalogue.categories.map((category) => {
        const services = catalogue.services.filter((service) => service.category_id === category.id);
        if (services.length === 0) return null;
        // The category holding the current choice starts open, so going back keeps context.
        const containsSelection = services.some((service) => service.id === selectedServiceId);
        return (
          <details
            key={category.id}
            open={containsSelection}
            className="group rounded-2xl border border-border bg-white"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm font-medium text-espresso focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
              <span className="grid">
                <span>{category.title}</span>
                <span className="text-xs font-normal text-espresso/70">
                  {services.length} {onlineBookingUi.servicesCount[lang]}
                </span>
              </span>
              <ChevronDown
                className="size-4 shrink-0 text-espresso/70 motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="grid gap-2 px-3 pb-3">
              {services.map((service) => {
                // Sequential packages cannot be booked online yet, so they stay visible but disabled.
                const onlineBookable = !isSequentialPackage(service);
                return (
                  <OptionButton
                    key={service.id}
                    disabled={!onlineBookable}
                    selected={service.id === selectedServiceId}
                    onSelect={() => onSelect(service)}
                  >
                    <span className="grid gap-0.5">
                      <span className="font-medium">{service.title}</span>
                      {!onlineBookable ? (
                        <span className="text-xs text-espresso/70">{onlineBookingUi.bookOnWhatsapp[lang]}</span>
                      ) : service.seance_length ? (
                        <span className="text-xs text-espresso/70">
                          {Math.round(service.seance_length / 60)} {onlineBookingUi.minutes[lang]}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-sm text-espresso/80">
                      {onlineBookingUi.from[lang]} {priceFormat.format(service.price_min)} {onlineBookingCurrency}
                    </span>
                  </OptionButton>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}

export function SpecialistStep({
  lang,
  serviceId,
  selectedSpecialistId,
  onSelect,
}: {
  lang: Language;
  serviceId: number;
  selectedSpecialistId?: number;
  onSelect: (specialist: BookingSpecialist) => void;
}) {
  const { state, retry } = useBookingData(`team:${serviceId}`, BOOKING_CACHE_MS.team, () =>
    fetchTeamMembers(serviceId).then((response) => response.teamMembers),
  );
  return (
    <div className="grid gap-3">
      <OptionButton
        selected={selectedSpecialistId === SPECIALIST_ANY_ID}
        onSelect={() => onSelect({ id: SPECIALIST_ANY_ID, name: onlineBookingUi.anySpecialist[lang] })}
      >
        <span className="grid gap-0.5">
          <span className="font-medium">{onlineBookingUi.anySpecialist[lang]}</span>
          <span className="text-xs text-espresso/70">{onlineBookingUi.anySpecialistHint[lang]}</span>
        </span>
      </OptionButton>
      <StepBody lang={lang} state={state} onRetry={retry} placeholderCount={3}>
        {(teamMembers: BookableTeamMember[]) => (
          <div className="grid gap-3">
            {teamMembers.map((member) => (
              <OptionButton
                key={member.id}
                selected={member.id === selectedSpecialistId}
                onSelect={() => onSelect({ id: member.id, name: member.name })}
              >
                <span className="grid gap-0.5">
                  <span className="font-medium">{member.name}</span>
                  {member.specialization ? (
                    <span className="text-xs text-espresso/70">{member.specialization}</span>
                  ) : null}
                </span>
              </OptionButton>
            ))}
          </div>
        )}
      </StepBody>
    </div>
  );
}

/**
 * Date and time on one step: the month calendar, with the day's times below it.
 * The times area reserves its height whether it is waiting, empty or full.
 */
export function DatetimeStep({
  lang,
  serviceId,
  specialistId,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
}: {
  lang: Language;
  serviceId: number;
  specialistId: number;
  selectedDate?: string;
  selectedSlot?: BookableSlot;
  onSelectDate: (date: string) => void;
  onSelectSlot: (slot: BookableSlot) => void;
}) {
  const from = dubaiDate(0);
  const to = dubaiDate(onlineBookingWindowDays);
  const dates = useBookingData(
    `dates:${serviceId}:${specialistId}:${from}:${to}`,
    BOOKING_CACHE_MS.dates,
    () => fetchDates({ serviceId, staffId: specialistId, from, to }).then((response) => response.dates),
  );
  const availableDates = dates.state.status === "ready" ? dates.state.data : [];

  return (
    <div className="grid gap-5">
      <AvailabilityCalendar
        lang={lang}
        availableDates={availableDates}
        selectedDate={selectedDate}
        onSelect={onSelectDate}
      />
      <div className={STEP_BODY_CLASS} aria-live="polite">
        {dates.state.status === "error" ? <ErrorBlock lang={lang} onRetry={dates.retry} /> : null}
        {dates.state.status === "loading" ? (
          <p className="py-6 text-center text-sm text-espresso/75">{onlineBookingUi.loading[lang]}</p>
        ) : null}
        {dates.state.status === "ready" && !selectedDate ? (
          <p className="py-6 text-center text-sm text-espresso/75">{onlineBookingUi.chooseDateFirst[lang]}</p>
        ) : null}
        {dates.state.status === "ready" && selectedDate ? (
          <TimeSlots
            key={selectedDate}
            lang={lang}
            serviceId={serviceId}
            specialistId={specialistId}
            date={selectedDate}
            selectedSlot={selectedSlot}
            onSelect={onSelectSlot}
          />
        ) : null}
      </div>
    </div>
  );
}

type TimePeriod = "morning" | "afternoon" | "evening";

/** Morning before noon, afternoon before 5 PM, evening after. Times are location-local HH:MM. */
function periodOf(time: string): TimePeriod {
  const hour = Number(time.split(":")[0]);
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

const PERIOD_ORDER: TimePeriod[] = ["morning", "afternoon", "evening"];

function TimeSlots({
  lang,
  serviceId,
  specialistId,
  date,
  selectedSlot,
  onSelect,
}: {
  lang: Language;
  serviceId: number;
  specialistId: number;
  date: string;
  selectedSlot?: BookableSlot;
  onSelect: (slot: BookableSlot) => void;
}) {
  const { state, retry } = useBookingData(
    `times:${serviceId}:${specialistId}:${date}`,
    BOOKING_CACHE_MS.slots,
    () => fetchSlots({ serviceId, staffId: specialistId, date }).then((response) => response.slots),
  );

  if (state.status === "loading") {
    return <Placeholders lang={lang} count={6} shape="chip" />;
  }
  if (state.status === "error") {
    return <ErrorBlock lang={lang} onRetry={retry} />;
  }
  if (state.data.length === 0) {
    return <p className="py-6 text-center text-sm text-espresso/75">{onlineBookingUi.noSlots[lang]}</p>;
  }

  return (
    <div className="grid gap-4">
      {PERIOD_ORDER.map((period) => {
        const slots = state.data.filter((slot) => periodOf(slot.time) === period);
        if (slots.length === 0) return null;
        return (
          <section key={period} className="grid gap-2" aria-labelledby={`period-${period}`}>
            <h3 id={`period-${period}`} className="text-xs font-medium uppercase tracking-wide text-espresso/70">
              {onlineBookingUi[period][lang]}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {slots.map((slot) => {
                const selected = selectedSlot?.datetime === slot.datetime;
                return (
                  <button
                    key={slot.datetime}
                    type="button"
                    onClick={() => onSelect(slot)}
                    aria-pressed={selected}
                    className={cn(
                      "min-h-11 rounded-full border px-3 text-sm tabular-nums text-espresso transition-colors focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
                      selected ? "border-espresso bg-espresso text-ivory" : "border-border bg-white hover:bg-ivory",
                    )}
                  >
                    {formatSlotTime(slot.time, lang)}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Formats an Altegio calendar date (YYYY-MM-DD) without browser time-zone shifts. */
export function formatCalendarDate(date: string, lang: Language) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(enquiryLocales[lang], {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Formats an Altegio "HH:MM" location-local time. */
export function formatSlotTime(time: string, lang: Language) {
  const [hour, minute] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(enquiryLocales[lang], {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, 0, 1, hour, minute)));
}

/** Today's date in Dubai plus `offsetDays`, as YYYY-MM-DD. */
export function dubaiDate(offsetDays: number) {
  const instant = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
