"use client";

import { useState } from "react";
import type { Language } from "@/data/site";
import { onlineBookingUi } from "@/data/inner/online-booking";
import { getBookingHref } from "@/lib/booking";
import type { BookableSlot, BookableService } from "./api";
import { BookingDetailsStep } from "./online-booking-details";
import { DateStep, ServiceStep, SpecialistStep, TimeStep, formatCalendarDate, formatSlotTime } from "./online-booking-steps";
import {
  BOOKING_STEP_ORDER,
  type BookingSelection,
  type BookingSpecialist,
  type BookingStep,
} from "./online-booking-types";

/**
 * Online appointment booking through Altegio. The customer moves through
 * service -> specialist -> date -> time -> details. Each step is keyed by the
 * choices before it, so changing a choice reloads the live availability.
 */
export function OnlineBookingFlow({ lang }: { lang: Language }) {
  const [step, setStep] = useState<BookingStep>("service");
  const [selection, setSelection] = useState<BookingSelection>({});
  const [booked, setBooked] = useState(false);

  const stepIndex = BOOKING_STEP_ORDER.indexOf(step);
  const canGoBack = stepIndex > 0 && !booked;

  function goBack() {
    const previous = BOOKING_STEP_ORDER[stepIndex - 1];
    if (previous) setStep(previous);
  }

  function chooseService(service: BookableService) {
    setSelection({ service });
    setStep("specialist");
  }

  function chooseSpecialist(specialist: BookingSpecialist) {
    setSelection((current) => ({ service: current.service, specialist }));
    setStep("date");
  }

  function chooseDate(date: string) {
    setSelection((current) => ({ ...current, date, slot: undefined }));
    setStep("time");
  }

  function chooseSlot(slot: BookableSlot) {
    setSelection((current) => ({ ...current, slot }));
    setStep("details");
  }

  if (booked) {
    return (
      <div className="grid gap-3 py-6 text-center" role="status">
        <h3 className="text-xl font-medium">{onlineBookingUi.confirmedTitle[lang]}</h3>
        <p className="text-sm leading-relaxed text-espresso/75">{onlineBookingUi.confirmedBody[lang]}</p>
      </div>
    );
  }

  const { service, specialist, date, slot } = selection;
  const whatsappHref = getBookingHref(lang, {
    kind: "appointment",
    service: service?.title,
    preferredDate: date,
    preferredTime: slot?.time,
  });

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-wide text-espresso/70">
          {onlineBookingUi.steps[step][lang]} · {stepIndex + 1}/{BOOKING_STEP_ORDER.length}
        </p>
        {canGoBack ? (
          <button type="button" onClick={goBack} className="min-h-11 rounded-full px-3 text-sm text-espresso underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2">
            {onlineBookingUi.back[lang]}
          </button>
        ) : null}
      </div>

      {step === "service" ? <ServiceStep lang={lang} onSelect={chooseService} /> : null}

      {step === "specialist" && service ? (
        <SpecialistStep lang={lang} serviceId={service.id} onSelect={chooseSpecialist} />
      ) : null}

      {step === "date" && service && specialist ? (
        <DateStep lang={lang} serviceId={service.id} specialistId={specialist.id} onSelect={chooseDate} />
      ) : null}

      {step === "time" && service && specialist && date ? (
        <TimeStep lang={lang} serviceId={service.id} specialistId={specialist.id} date={date} onSelect={chooseSlot} />
      ) : null}

      {step === "details" && service && specialist && date && slot ? (
        <>
          <SummaryCard
            lang={lang}
            serviceTitle={service.title}
            specialistName={specialist.name}
            date={formatCalendarDate(date, lang)}
            time={formatSlotTime(slot.time, lang)}
          />
          <BookingDetailsStep
            lang={lang}
            selection={{ service, specialist, date, slot }}
            onBooked={() => setBooked(true)}
          />
        </>
      ) : null}

      <a
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        className="justify-self-center text-center text-xs text-espresso/75 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
      >
        {onlineBookingUi.whatsappFallback[lang]}
      </a>
    </div>
  );
}

function SummaryCard({
  lang,
  serviceTitle,
  specialistName,
  date,
  time,
}: {
  lang: Language;
  serviceTitle: string;
  specialistName: string;
  date: string;
  time: string;
}) {
  return (
    <dl className="grid gap-2 rounded-2xl border border-border bg-ivory/40 p-4 text-sm">
      <div className="flex justify-between gap-3"><dt className="text-espresso/70">{onlineBookingUi.steps.service[lang]}</dt><dd className="text-end font-medium">{serviceTitle}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-espresso/70">{onlineBookingUi.steps.specialist[lang]}</dt><dd className="text-end font-medium">{specialistName}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-espresso/70">{onlineBookingUi.steps.date[lang]}</dt><dd className="text-end font-medium">{date}, {time}</dd></div>
    </dl>
  );
}
