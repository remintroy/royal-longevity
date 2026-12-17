"use client";

import { createContext, useContext, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { Language } from "@/data/site";

const OnlineBookingDialog = dynamic(() => import("@/components/inner/online-booking/online-booking-dialog"));

type BookingDialogContextValue = {
  /** False when Altegio is not configured; booking CTAs then keep their page link. */
  enabled: boolean;
  openBooking: () => void;
};

const BookingDialogContext = createContext<BookingDialogContextValue | null>(null);

/** Null outside the provider, or when the server has no online booking configured. */
export function useBookingDialog() {
  return useContext(BookingDialogContext);
}

export function BookingProvider({
  lang,
  onlineBookingEnabled,
  children,
}: {
  lang: Language;
  onlineBookingEnabled: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const value = useMemo<BookingDialogContextValue>(
    () => ({ enabled: onlineBookingEnabled, openBooking: () => setOpen(true) }),
    [onlineBookingEnabled],
  );
  return (
    <BookingDialogContext.Provider value={value}>
      {children}
      {open && onlineBookingEnabled ? <OnlineBookingDialog lang={lang} onClose={() => setOpen(false)} /> : null}
    </BookingDialogContext.Provider>
  );
}
