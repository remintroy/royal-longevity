"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ChevronLeft } from "lucide-react";
import type { Language } from "@/data/site";
import { onlineBookingUi } from "@/data/inner/online-booking";
import { getBookingHref } from "@/lib/booking";
import { cn } from "@/lib/utils";
import type { BookableService, BookableSlot } from "./api";
import { BookingDetailsStep } from "./online-booking-details";
import { DatetimeStep, ServiceStep, SpecialistStep, formatCalendarDate, formatSlotTime } from "./online-booking-steps";
import {
  BOOKING_STEP_ORDER,
  isParallelPackage,
  SPECIALIST_ANY_ID,
  type BookingSelection,
  type BookingSpecialist,
  type BookingStep,
} from "./online-booking-types";

/** Reserved height for the whole flow, so the page below it does not jump between steps. */
const FLOW_MIN_HEIGHT_CLASS = "min-h-[30rem]";

/**
 * Online appointment booking through Altegio: service -> specialist -> date
 * and time -> details. Changing a choice clears the choices after it, and
 * each step loads its own live availability.
 */
export function OnlineBookingFlow({ lang, inDialog = false }: { lang: Language; inDialog?: boolean }) {
  const [step, setStep] = useState<BookingStep>("service");
  const [selection, setSelection] = useState<BookingSelection>({});
  const [booked, setBooked] = useState(false);
  const flowRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lenis = useLenis();
  const scrolledStep = useRef<BookingStep>(step);

  // Bring the top of the flow into view on every step change, then move focus
  // to the new step's heading without a second scroll. The first step is not
  // scrolled to, so the page does not jump when the flow loads.
  useEffect(() => {
    if (scrolledStep.current === step) return;
    scrolledStep.current = step;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const element = flowRef.current;
    if (element) {
      // Inside the popup, the page behind must not move, so only the popup's own scroll container moves.
      if (lenis && !inDialog) {
        lenis.scrollTo(element, { offset: -16, immediate: reduceMotion });
      } else {
        element.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
      }
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step, lenis, inDialog]);

  const stepIndex = BOOKING_STEP_ORDER.indexOf(step);
  const canGoBack = stepIndex > 0 && !booked;

  function goBack() {
    // Parallel packages skip the specialist step, so Back from the date goes straight to the service.
    const skipsSpecialist = step === "datetime" && selection.service !== undefined && isParallelPackage(selection.service);
    const previous = skipsSpecialist ? "service" : BOOKING_STEP_ORDER[stepIndex - 1];
    if (previous) setStep(previous);
  }

  function chooseService(service: BookableService) {
    if (isParallelPackage(service)) {
      // Altegio assigns the people for parallel packages, so the choice is "any team member".
      setSelection({ service, specialist: { id: SPECIALIST_ANY_ID, name: onlineBookingUi.anySpecialist[lang] } });
      setStep("datetime");
      return;
    }
    setSelection({ service });
    setStep("specialist");
  }

  function chooseSpecialist(specialist: BookingSpecialist) {
    setSelection((current) => ({ service: current.service, specialist }));
    setStep("datetime");
  }

  function chooseDate(date: string) {
    setSelection((current) => ({ ...current, date, slot: undefined }));
  }

  function chooseSlot(slot: BookableSlot) {
    setSelection((current) => ({ ...current, slot }));
    setStep("details");
  }

  const { service, specialist, date, slot } = selection;
  const whatsappHref = getBookingHref(lang, {
    kind: "appointment",
    service: service?.title,
    preferredDate: date,
    preferredTime: slot?.time,
  });

  return (
    <div ref={flowRef} className={cn("grid scroll-mt-4 content-start gap-5", FLOW_MIN_HEIGHT_CLASS)}>
      {booked ? (
        <BookedMessage lang={lang} />
      ) : (
        <>
          <FlowHeader
            lang={lang}
            step={step}
            stepIndex={stepIndex}
            canGoBack={canGoBack}
            headingRef={headingRef}
            onBack={goBack}
          />

          <div key={step} className="grid gap-5 motion-safe:animate-menu-in">
            {step === "service" ? (
              <ServiceStep lang={lang} selectedServiceId={service?.id} onSelect={chooseService} />
            ) : null}

            {step === "specialist" && service ? (
              <SpecialistStep
                lang={lang}
                serviceId={service.id}
                selectedSpecialistId={specialist?.id}
                onSelect={chooseSpecialist}
              />
            ) : null}

            {step === "datetime" && service && specialist ? (
              <DatetimeStep
                lang={lang}
                serviceId={service.id}
                specialistId={specialist.id}
                selectedDate={date}
                selectedSlot={slot}
                onSelectDate={chooseDate}
                onSelectSlot={chooseSlot}
              />
            ) : null}

            {step === "details" && service && specialist && date && slot ? (
              <>
                <SelectionSummary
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
          </div>
        </>
      )}

      {booked ? null : (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="justify-self-center text-center text-xs text-espresso/75 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          {onlineBookingUi.whatsappFallback[lang]}
        </a>
      )}
    </div>
  );
}

/**
 * Header with a fixed layout: the back control always keeps its space (hidden,
 * not removed), and the step counter and progress bar never change width.
 */
function FlowHeader({
  lang,
  step,
  stepIndex,
  canGoBack,
  headingRef,
  onBack,
}: {
  lang: Language;
  step: BookingStep;
  stepIndex: number;
  canGoBack: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
}) {
  const total = BOOKING_STEP_ORDER.length;
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          tabIndex={canGoBack ? 0 : -1}
          aria-hidden={!canGoBack}
          className={cn(
            "flex min-h-11 items-center gap-1 rounded-full px-3 text-sm text-espresso hover:bg-ivory focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
            !canGoBack && "invisible",
          )}
        >
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {onlineBookingUi.back[lang]}
        </button>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="truncate text-base font-medium text-espresso focus:outline-none"
        >
          {onlineBookingUi.steps[step][lang]}
        </h2>
        <p className="text-xs tabular-nums text-espresso/70">
          {stepIndex + 1} / {total}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {BOOKING_STEP_ORDER.map((name, index) => (
          <span
            key={name}
            className={cn("h-1 rounded-full transition-colors", index <= stepIndex ? "bg-espresso" : "bg-border")}
          />
        ))}
      </div>
    </div>
  );
}

function SelectionSummary({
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
      <div className="flex justify-between gap-3">
        <dt className="text-espresso/70">{onlineBookingUi.steps.service[lang]}</dt>
        <dd className="text-end font-medium">{serviceTitle}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-espresso/70">{onlineBookingUi.steps.specialist[lang]}</dt>
        <dd className="text-end font-medium">{specialistName}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-espresso/70">{onlineBookingUi.steps.datetime[lang]}</dt>
        <dd className="text-end font-medium">
          {date}, {time}
        </dd>
      </div>
    </dl>
  );
}

function BookedMessage({ lang }: { lang: Language }) {
  return (
    <div className="grid content-center gap-3 py-6 text-center" role="status">
      <h2 className="text-xl font-medium">{onlineBookingUi.confirmedTitle[lang]}</h2>
      <p className="text-sm leading-relaxed text-espresso/75">{onlineBookingUi.confirmedBody[lang]}</p>
    </div>
  );
}
