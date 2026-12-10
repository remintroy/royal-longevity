"use client";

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
  type BookingCatalogue,
} from "./api";
import { SPECIALIST_ANY_ID, type BookingSpecialist } from "./online-booking-types";
import { useBookingData, type BookingDataState } from "./use-booking-data";

/** Shared chrome for loading, error and empty states. */
export function StepStatus<T>({
  lang,
  state,
  onRetry,
  children,
}: {
  lang: Language;
  state: BookingDataState<T>;
  onRetry: () => void;
  children: (data: T) => React.ReactNode;
}) {
  if (state.status === "loading") {
    return <p role="status" className="py-8 text-center text-sm text-espresso/75">{onlineBookingUi.loading[lang]}</p>;
  }
  if (state.status === "error") {
    return (
      <div className="grid justify-items-center gap-3 py-8 text-center text-sm text-espresso/75">
        <p role="alert">{onlineBookingUi.loadFailed[lang]}</p>
        <button type="button" onClick={onRetry} className="min-h-11 rounded-full border border-border px-5 text-espresso hover:bg-ivory focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2">
          {onlineBookingUi.retry[lang]}
        </button>
      </div>
    );
  }
  return <>{children(state.data)}</>;
}

/** A selectable row. Touch target is at least 44px tall. */
export function OptionButton({
  children,
  onSelect,
  selected = false,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start text-sm text-espresso transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
        selected ? "border-espresso bg-ivory" : "border-border bg-white",
      )}
    >
      {children}
    </button>
  );
}

export function ServiceStep({ lang, onSelect }: { lang: Language; onSelect: (service: BookableService) => void }) {
  const { state, retry } = useBookingData<BookingCatalogue>(fetchCatalogue);
  return (
    <StepStatus lang={lang} state={state} onRetry={retry}>
      {({ services, categories }) => {
        const locale = enquiryLocales[lang];
        const priceFormat = new Intl.NumberFormat(locale);
        return (
          <div className="grid gap-6">
            {categories.map((category) => {
              const categoryServices = services.filter((service) => service.category_id === category.id);
              if (categoryServices.length === 0) return null;
              return (
                <section key={category.id} className="grid gap-2" aria-labelledby={`category-${category.id}`}>
                  <h3 id={`category-${category.id}`} className="text-xs font-medium uppercase tracking-wide text-espresso/70">
                    {category.title}
                  </h3>
                  {categoryServices.map((service) => (
                    <OptionButton key={service.id} onSelect={() => onSelect(service)}>
                      <span className="grid gap-0.5">
                        <span className="font-medium">{service.title}</span>
                        {service.seance_length ? (
                          <span className="text-xs text-espresso/70">
                            {Math.round(service.seance_length / 60)} {onlineBookingUi.minutes[lang]}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-sm text-espresso/80">
                        {onlineBookingUi.from[lang]} {priceFormat.format(service.price_min)} {onlineBookingCurrency}
                      </span>
                    </OptionButton>
                  ))}
                </section>
              );
            })}
          </div>
        );
      }}
    </StepStatus>
  );
}

export function SpecialistStep({
  lang,
  serviceId,
  onSelect,
}: {
  lang: Language;
  serviceId: number;
  onSelect: (specialist: BookingSpecialist) => void;
}) {
  const { state, retry } = useBookingData(() => fetchTeamMembers(serviceId));
  return (
    <div className="grid gap-3">
      <OptionButton onSelect={() => onSelect({ id: SPECIALIST_ANY_ID, name: onlineBookingUi.anySpecialist[lang] })}>
        <span className="grid gap-0.5">
          <span className="font-medium">{onlineBookingUi.anySpecialist[lang]}</span>
          <span className="text-xs text-espresso/70">{onlineBookingUi.anySpecialistHint[lang]}</span>
        </span>
      </OptionButton>
      <StepStatus lang={lang} state={state} onRetry={retry}>
        {({ teamMembers }) =>
          teamMembers.map((member) => (
            <OptionButton key={member.id} onSelect={() => onSelect({ id: member.id, name: member.name })}>
              <span className="grid gap-0.5">
                <span className="font-medium">{member.name}</span>
                {member.specialization ? <span className="text-xs text-espresso/70">{member.specialization}</span> : null}
              </span>
            </OptionButton>
          ))
        }
      </StepStatus>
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

export function DateStep({
  lang,
  serviceId,
  specialistId,
  onSelect,
}: {
  lang: Language;
  serviceId: number;
  specialistId: number;
  onSelect: (date: string) => void;
}) {
  const from = dubaiDate(0);
  const to = dubaiDate(onlineBookingWindowDays);
  const { state, retry } = useBookingData(() =>
    fetchDates({ serviceId, staffId: specialistId, from, to }).then((response) => response.dates),
  );
  return (
    <StepStatus lang={lang} state={state} onRetry={retry}>
      {(dates) =>
        dates.length === 0 ? (
          <p className="py-8 text-center text-sm text-espresso/75">{onlineBookingUi.noDates[lang]}</p>
        ) : (
          <div className="grid gap-2">
            {dates.map((date) => (
              <OptionButton key={date} onSelect={() => onSelect(date)}>
                {formatCalendarDate(date, lang)}
              </OptionButton>
            ))}
          </div>
        )
      }
    </StepStatus>
  );
}

export function TimeStep({
  lang,
  serviceId,
  specialistId,
  date,
  onSelect,
}: {
  lang: Language;
  serviceId: number;
  specialistId: number;
  date: string;
  onSelect: (slot: BookableSlot) => void;
}) {
  const { state, retry } = useBookingData(() =>
    fetchSlots({ serviceId, staffId: specialistId, date }).then((response) => response.slots),
  );
  return (
    <StepStatus lang={lang} state={state} onRetry={retry}>
      {(slots) =>
        slots.length === 0 ? (
          <p className="py-8 text-center text-sm text-espresso/75">{onlineBookingUi.noSlots[lang]}</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
            {slots.map((slot) => (
              <button
                key={slot.datetime}
                type="button"
                onClick={() => onSelect(slot)}
                className="min-h-11 rounded-full border border-border bg-white px-3 text-sm text-espresso transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
              >
                {formatSlotTime(slot.time, lang)}
              </button>
            ))}
          </div>
        )
      }
    </StepStatus>
  );
}
