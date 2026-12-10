"use client";

import { useId, useState } from "react";
import type { Language } from "@/data/site";
import { onlineBookingUi } from "@/data/inner/online-booking";
import { cn } from "@/lib/utils";
import { createBooking, requestCode, BookingApiError } from "./api";
import type { BookingSelection } from "./online-booking-types";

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
  const formId = useId();
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const normalizedPhone = phone.replace(/[\s()-]/g, "");

  function validate(): string | null {
    if (!fullname.trim()) return onlineBookingUi.invalidName[lang];
    if (!PHONE_PATTERN.test(normalizedPhone)) return onlineBookingUi.invalidPhone[lang];
    return null;
  }

  async function handleSendCode() {
    const validationError = validate();
    if (validationError) return setError(validationError);
    setError(null);
    setPending(true);
    try {
      await requestCode({ phone: normalizedPhone, fullname: fullname.trim() });
      setCodeSent(true);
    } catch (requestError) {
      setError(messageFor(requestError, lang));
    } finally {
      setPending(false);
    }
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validate();
    if (validationError) return setError(validationError);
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
        code: code.trim(),
      });
      onBooked();
    } catch (requestError) {
      setError(messageFor(requestError, lang));
    } finally {
      setPending(false);
    }
  }

  return (
    <form id={formId} onSubmit={handleConfirm} noValidate className="grid gap-4">
      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.name[lang]}</span>
        <input className={inputClass} autoComplete="name" value={fullname} onChange={(event) => setFullname(event.target.value)} maxLength={100} required />
      </label>
      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.phone[lang]}</span>
        <span className="text-xs text-espresso/70">{onlineBookingUi.phoneHint[lang]}</span>
        <input className={inputClass} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} required />
      </label>
      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.email[lang]}</span>
        <input className={inputClass} type="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={120} />
      </label>
      <label className="grid gap-2 text-sm">
        <span>{onlineBookingUi.comment[lang]}</span>
        <textarea className="min-h-24 w-full resize-y rounded-2xl border border-border bg-white p-4 text-base text-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold" rows={3} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
      </label>

      <div className="grid gap-3 rounded-2xl bg-ivory/60 p-4">
        <button
          type="button"
          onClick={handleSendCode}
          disabled={pending}
          className="min-h-11 justify-self-start rounded-full border border-espresso px-5 text-sm text-espresso transition-colors hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          {onlineBookingUi.sendCode[lang]}
        </button>
        {codeSent ? <p className="text-xs text-espresso/75">{onlineBookingUi.codeSent[lang]}</p> : null}
        <label className="grid gap-2 text-sm">
          <span>{onlineBookingUi.code[lang]}</span>
          <input className={cn(inputClass, "tracking-widest")} inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} maxLength={6} />
        </label>
      </div>

      {error ? <p role="alert" className="text-sm text-[#8a2e2e]">{error}</p> : null}

      <button
        type="submit"
        disabled={pending}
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
