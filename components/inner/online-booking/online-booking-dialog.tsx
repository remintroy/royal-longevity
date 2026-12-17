"use client";

import { useId } from "react";
import { Button, Dialog, Modal, ModalOverlay } from "react-aria-components";
import { X } from "lucide-react";
import type { Language } from "@/data/site";
import { enquiryUi } from "@/data/inner/enquiry";
import { usePopupMotion } from "@/components/ui/use-popup-motion";
import { OnlineBookingFlow } from "./online-booking-flow";

/**
 * Booking popup. Loaded on demand by the booking provider, so the booking
 * flow's JavaScript only reaches visitors who open it.
 */
export default function OnlineBookingDialog({ lang, onClose }: { lang: Language; onClose: () => void }) {
  const titleId = useId();
  const { overlayRef, close } = usePopupMotion(onClose);
  return (
    <ModalOverlay
      ref={overlayRef}
      style={{ opacity: 0 }}
      isOpen
      isDismissable
      onOpenChange={(open) => {
        if (!open) close();
      }}
      data-lenis-prevent
      className="fixed inset-0 z-[60] flex items-end justify-center bg-espresso/40 p-0 backdrop-blur-[6px] motion-reduce:backdrop-blur-none sm:items-center sm:p-6"
    >
      <Modal className="flex h-dvh w-full overflow-hidden bg-white text-espresso sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:max-w-lg sm:rounded-3xl sm:border sm:border-border sm:shadow-xl">
        <Dialog
          aria-labelledby={titleId}
          className="flex min-h-0 w-full flex-col outline-none"
          lang={lang}
          dir={lang === "ar" ? "rtl" : "ltr"}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6 sm:pt-5">
            <h2 id={titleId} className="text-xl leading-snug font-medium sm:text-2xl">
              {enquiryUi.bookingTitle[lang]}
            </h2>
            <Button
              autoFocus
              onPress={close}
              aria-label={enquiryUi.close[lang]}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-white text-espresso transition-colors hover:bg-ivory data-focus-visible:outline-2 data-focus-visible:outline-gold data-focus-visible:outline-offset-2"
            >
              <X size={20} aria-hidden="true" />
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-8 sm:px-6" data-lenis-prevent>
            <OnlineBookingFlow lang={lang} inDialog />
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
