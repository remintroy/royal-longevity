"use client";

import { useMemo } from "react";
import { parseDate, today, type DateValue } from "@internationalized/date";
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  I18nProvider,
} from "react-aria-components";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Language } from "@/data/site";
import { enquiryLocales } from "@/data/inner/enquiry-controls";
import { onlineBookingUi, onlineBookingWindowDays } from "@/data/inner/online-booking";

const DUBAI_TIME_ZONE = "Asia/Dubai";

/**
 * Month grid of live availability. Only dates Altegio reports as bookable are
 * selectable; the rest are dimmed. The grid always reserves six weeks, so
 * moving between months, or the grid filling in once availability loads, does
 * not move the content below it.
 */
export function AvailabilityCalendar({
  lang,
  availableDates,
  selectedDate,
  onSelect,
}: {
  lang: Language;
  /** Bookable dates as YYYY-MM-DD. Empty while availability is loading. */
  availableDates: string[];
  selectedDate?: string;
  onSelect: (date: string) => void;
}) {
  const todayInDubai = today(DUBAI_TIME_ZONE);
  const lastBookableDate = todayInDubai.add({ days: onlineBookingWindowDays });
  const bookable = useMemo(() => new Set(availableDates), [availableDates]);
  const firstBookable = availableDates.length > 0 ? parseDate(availableDates[0]) : todayInDubai;

  return (
    <I18nProvider locale={enquiryLocales[lang]}>
      <Calendar
        aria-label={onlineBookingUi.steps.datetime[lang]}
        value={selectedDate ? parseDate(selectedDate) : null}
        defaultFocusedValue={firstBookable}
        minValue={todayInDubai}
        maxValue={lastBookableDate}
        isDateUnavailable={(date: DateValue) => !bookable.has(date.toString())}
        onChange={(date) => onSelect(date.toString())}
        className="grid gap-3"
      >
        <header className="flex items-center justify-between gap-1">
          <Button
            slot="previous"
            aria-label={onlineBookingUi.previousMonth[lang]}
            className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-ivory data-focus-visible:ring-2 data-focus-visible:ring-gold data-disabled:opacity-30"
          >
            <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Button>
          <Heading className="text-center text-base font-medium" />
          <Button
            slot="next"
            aria-label={onlineBookingUi.nextMonth[lang]}
            className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-ivory data-focus-visible:ring-2 data-focus-visible:ring-gold data-disabled:opacity-30"
          >
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Button>
        </header>
        <div className="min-h-[19rem]">
          <CalendarGrid weekdayStyle="short" className="w-full table-fixed border-collapse">
            <CalendarGridHeader>
              {(day) => (
                <CalendarHeaderCell className="pb-2 text-center text-xs font-normal text-espresso/70">
                  {day}
                </CalendarHeaderCell>
              )}
            </CalendarGridHeader>
            <CalendarGridBody>
              {(date) => (
                <CalendarCell
                  date={date}
                  className="flex h-11 w-full cursor-pointer items-center justify-center rounded-full text-sm tabular-nums outline-none hover:bg-ivory data-focus-visible:ring-2 data-focus-visible:ring-inset data-focus-visible:ring-gold data-selected:bg-espresso data-selected:text-ivory data-disabled:cursor-default data-disabled:text-espresso/30 data-disabled:line-through data-disabled:hover:bg-transparent data-outside-month:invisible"
                />
              )}
            </CalendarGridBody>
          </CalendarGrid>
        </div>
      </Calendar>
      <p className="pt-3 text-center text-xs text-espresso/70">{onlineBookingUi.dimmedDatesHint[lang]}</p>
    </I18nProvider>
  );
}
