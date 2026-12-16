"use client";

import { useState } from "react";
import type { Language } from "@/data/site";
import { onlineBookingUi } from "@/data/inner/online-booking";
import { BookingApiError, createBooking } from "./api";
import type { BookingSelection } from "./online-booking-types";
import { forgetBookingResponses } from "./use-booking-data";

const inputClass =
  "min-h-12 w-full rounded-2xl border border-border bg-white px-4 text-base text-espresso placeholder:text-espresso/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

export function BookingDetailsStep({
  lang,
  selection,
  onBooked,
}: {
  lang: Language;
  selection: Required<Pick<BookingSelection, "service" | "specialist" | "date" | "slot">>;
  onBooked: () => void;
}) {
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const normalizedPhone = phone.replace(/[\s()-]/g, "");

  function validate(): string | null {
    if (!fullname.trim()) return onlineBookingUi.invalidName[lang];
    if (!PHONE_PATTERN.test(normalizedPhone)) return onlineBookingUi.invalidPhone[lang];
    return null;
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setPending(true);
    try {
      await createBooking({
        serviceId: selection.service.id,
        staffId: selection.specialist.id,
        datetime: selection.slot.datetime,
        phone: normalizedPhone,
        fullname: fullname.trim(),
        email: email.trim(),
        comment: comment.trim(),
      });
      onBooked();
    } catch (requestError) {
      // The slot may have been taken meanwhile: re-check times when the guest goes back.
      forgetBookingResponses("times:");
      setError(messageFor(requestError, lang));
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleConfirm} noValidate className="grid gap-4">
      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.name[lang]}</span>
        <input
          className={inputClass}
          autoComplete="name"
          value={fullname}
          maxLength={100}
          required
          onChange={(event) => setFullname(event.target.value)}
        />
      </label>

      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.phone[lang]}</span>
        <span className="text-xs text-espresso/70">{onlineBookingUi.phoneHint[lang]}</span>
        <input
          className={inputClass}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          value={phone}
          required
          onChange={(event) => setPhone(event.target.value)}
        />
      </label>

      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.email[lang]}</span>
        <input
          className={inputClass}
          type="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          maxLength={120}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.comment[lang]}</span>
        <textarea
          className="min-h-24 w-full resize-y rounded-2xl border border-border bg-white p-4 text-base text-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </label>

      {/* Reserved line: the message appearing or clearing never moves the button. */}
      <p role="alert" className="min-h-5 text-sm text-[#8a2e2e]">
        {error ?? ""}
      </p>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="flex min-h-14 w-full items-center justify-center rounded-full bg-espresso px-6 text-sm font-semibold text-ivory transition-colors hover:bg-espresso/90 active:bg-espresso/80 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
      >
        {pending ? onlineBookingUi.submitting[lang] : onlineBookingUi.confirm[lang]}
      </button>
    </form>
  );
}

function messageFor(error: unknown, lang: Language) {
  if (error instanceof BookingApiError) return error.message;
  return onlineBookingUi.loadFailed[lang];
}
