"use client";

import * as React from "react";
import { useRef } from "react";
import { useParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBookingDialog } from "@/components/providers/booking-provider";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export interface BookingCtaProps extends React.HTMLAttributes<HTMLElement> {
  href?: string;
  target?: React.HTMLAttributeAnchorTarget;
  rel?: string;
  label: string;
  enquiry?: boolean;
  serviceSlug?: string;
  iconClassName?: string;
}

export const BookingCta = React.forwardRef<HTMLElement, BookingCtaProps>(
  ({ className, iconClassName, label, enquiry = false, serviceSlug, href, target, rel, ...props }, ref) => {
    const params = useParams<{ lang: string }>();
    const bookingDialog = useBookingDialog();
    const containerRef = useRef<HTMLElement>(null);
    const circleRef = useRef<HTMLSpanElement>(null);
    const textRef = useRef<HTMLSpanElement>(null);
    const arrowRef = useRef<HTMLSpanElement>(null);

    const { contextSafe } = useGSAP({ scope: containerRef });

    const handleMouseEnter = contextSafe(
      (e: React.MouseEvent<HTMLElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        if (
          !circleRef.current ||
          !textRef.current ||
          !arrowRef.current ||
          !containerRef.current
        )
          return;

        const containerRect = containerRef.current.getBoundingClientRect();
        const circleRect = circleRef.current.getBoundingClientRect();
        const textRect = textRef.current.getBoundingClientRect();

        const isRtl = document.documentElement.dir === "rtl";
        const direction = isRtl ? -1 : 1;

        let circleMoveX, textMoveX;

        if (!isRtl) {
          // LTR: Circle moves right to touch 7px right padding
          circleMoveX = containerRect.right - 7 - circleRect.right;
          // LTR: Text moves left to sit exactly 20px from left edge (7px padding + 13px extra space)
          textMoveX = containerRect.left + 20 - textRect.left;
        } else {
          // RTL: Circle moves left to touch 7px left padding
          circleMoveX = containerRect.left + 7 - circleRect.left;
          // RTL: Text moves right to sit exactly 20px from right edge
          textMoveX = containerRect.right - 20 - textRect.right;
        }

        const config = { duration: 0.7, ease: "power3.inOut", overwrite: true };

        gsap.to(circleRef.current, { x: circleMoveX, ...config });
        gsap.to(textRef.current, { x: textMoveX, ...config });
        gsap.to(arrowRef.current, { rotation: 360 * direction, ...config });

        props.onMouseEnter?.(e);
      },
    );

    const handleMouseLeave = contextSafe(
      (e: React.MouseEvent<HTMLElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          gsap.set([circleRef.current, textRef.current, arrowRef.current], {
            clearProps: "transform",
          });
          return;
        }
        if (!circleRef.current || !textRef.current || !arrowRef.current) return;

        const config = { duration: 0.7, ease: "power3.inOut", overwrite: true };

        gsap.to(circleRef.current, { x: 0, ...config });
        gsap.to(textRef.current, { x: 0, ...config });
        gsap.to(arrowRef.current, { rotation: 0, ...config });

        props.onMouseLeave?.(e);
      },
    );

    // Enquiry CTAs link to the appointments page, carrying the service so the
    // WhatsApp fallback can pre-select it. Where online booking is configured,
    // booking links open the booking popup instead; the page stays the fallback.
    const lang = params.lang === "ar" ? "ar" : "en";
    const appointmentsHref = `/${lang}/appointments${serviceSlug ? `?service=${encodeURIComponent(serviceSlug)}` : ""}`;
    const opensBookingDialog = Boolean(bookingDialog?.enabled) && (enquiry || href === `/${lang}/appointments`);
    const content = (
      <>
        <span
          ref={circleRef}
          className={cn(
            "relative z-10 grid w-10 h-10 flex-shrink-0 place-content-center rounded-full bg-ivory text-espresso text-[20px] me-[14px]",
            iconClassName,
          )}
          aria-hidden="true"
        >
          <span className="rtl:-scale-x-100 flex place-content-center">
            <span ref={arrowRef} className="block">
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </span>
          </span>
        </span>
        <span ref={textRef} className="relative z-0 whitespace-nowrap">
          {label}
        </span>
        <span className="w-[13px] flex-shrink-0" aria-hidden="true" />
      </>
    );
    const sharedProps = {
      ...props,
      className: cn(
        "group relative inline-flex cursor-pointer items-center px-[7px] py-[6px] min-h-[54px] rounded-full bg-espresso text-ivory text-sm font-bold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-3 hover:bg-[#422b1b]",
        className,
      ),
      ref: (node: HTMLElement | null) => {
        containerRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
        props.onClick?.(event);
        if (opensBookingDialog) {
          event.preventDefault();
          bookingDialog?.openBooking();
        }
      },
    };

    return (
      <a {...sharedProps} href={enquiry ? appointmentsHref : href} target={target} rel={rel}>
        {content}
      </a>
    );
  },
);
BookingCta.displayName = "BookingCta";
