"use client";

import { Dialog, Modal, ModalOverlay, Button } from "react-aria-components";
import { useId } from "react";
import { X } from "lucide-react";
import type { Language } from "@/data/site";
import { enquiryUi } from "@/data/inner/enquiry";
import { usePopupMotion } from "@/components/ui/use-popup-motion";
import { AppointmentEnquiry } from "./appointment-enquiry";
import { OnlineBookingFlow } from "./online-booking/online-booking-flow";
import type { ServiceGroup } from "@/data/catalogue/enquiry-groups";

export default function BookingDialog({ lang, initialService, serviceGroups, onlineBookingEnabled, onClose }: {
  lang: Language;
  serviceGroups: ServiceGroup[];
  initialService?: string;
  /** True when the server has Altegio credentials; otherwise appointments use WhatsApp. */
  onlineBookingEnabled: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const { overlayRef, close } = usePopupMotion(onClose);
  return (
    <ModalOverlay
      ref={overlayRef}
      style={{ opacity: 0 }}
      isOpen
      isDismissable
      onOpenChange={(open) => { if (!open) close(); }}
      data-lenis-prevent
      className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/40 backdrop-blur-[6px] motion-reduce:backdrop-blur-none p-3 sm:p-6"
    >
      <Modal className="flex max-h-[calc(100dvh-24px)] w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-white text-espresso shadow-xl sm:max-h-[calc(100dvh-48px)]">
        <Dialog aria-labelledby={titleId} className="flex min-h-0 w-full flex-col outline-none" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
          <div className="flex shrink-0 items-center justify-between gap-3 bg-white px-5 py-4 sm:px-6 sm:pt-5">
            <h2 id={titleId} className="text-xl leading-snug font-medium sm:text-2xl">{enquiryUi.bookingTitle[lang]}</h2>
            <Button autoFocus onPress={close} aria-label={enquiryUi.close[lang]} className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-white text-espresso transition-colors hover:bg-ivory data-focus-visible:outline-2 data-focus-visible:outline-gold data-focus-visible:outline-offset-2">
              <X size={20} aria-hidden="true" />
            </Button>
          </div>
          {onlineBookingEnabled ? (
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-6" data-lenis-prevent>
              <OnlineBookingFlow lang={lang} />
            </div>
          ) : (
            <AppointmentEnquiry lang={lang} initialService={initialService} serviceGroups={serviceGroups} inDialog />
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
