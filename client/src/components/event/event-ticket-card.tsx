import {
  forwardRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { Clock, Copy, MapPin, Ticket, UserRound } from "lucide-react";

import { formatDateTime } from "../../utils/formatters";
import { cn } from "../../lib/cn";
import { BookingBarcode } from "./booking-barcode";

export type EventTicketStatus =
  | "CONFIRMED"
  | "CANCELLED"
  | "CHECKED_IN";

export type EventTicketCardProps = Readonly<
  {
    eventName: string;
    eventDateTime: string;
    category?: string;
    venue: string;
    location: string;
    eventImageSrc: string;
    eventImageAlt: string;
    bookingId: string;
    holderName?: string;
    ticketType?: string;
    quantity: number;
    bookingDate: string;
    totalPrice?: string;
    status: EventTicketStatus;
  } & ComponentPropsWithoutRef<"article">
>;

const statusLabels: Record<EventTicketStatus, string> = {
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  CHECKED_IN: "Checked in",
};

const statusStyles: Record<EventTicketStatus, string> = {
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-rose-100 text-rose-800",
  CHECKED_IN: "bg-sky-100 text-sky-800",
};

function getEventDateParts(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return {
      day: "--",
      month: "TBD",
      dateLabel: "Date to be announced",
      timeLabel: "Time to be announced",
    };
  }

  return {
    day: new Intl.DateTimeFormat(undefined, { day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat(undefined, { month: "short" }).format(date),
    dateLabel: new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date),
    timeLabel: new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date),
  };
}

export const EventTicketCard = forwardRef<
  HTMLElement,
  EventTicketCardProps
>(
  (
    {
      className,
      children,
      eventName,
      eventDateTime,
      category,
      venue,
      location,
      eventImageSrc,
      eventImageAlt,
      bookingId,
      holderName,
      ticketType,
      quantity,
      bookingDate,
      totalPrice,
      status,
      ...props
    },
    ref,
  ) => {
    const [copyFeedback, setCopyFeedback] = useState("");
    const eventDate = getEventDateParts(eventDateTime);

    async function handleCopyBookingId() {
      setCopyFeedback("");

      if (typeof navigator === "undefined" || !navigator.clipboard) {
        setCopyFeedback("Clipboard is unavailable in this browser.");
        return;
      }

      try {
        await navigator.clipboard.writeText(bookingId);
        setCopyFeedback("Booking ID copied.");
      } catch (error) {
        console.error("Could not copy the ticket booking ID:", error);
        setCopyFeedback("Could not copy the booking ID.");
      }
    }

    return (
      <article
        ref={ref}
        data-slot="event-ticket-card"
        data-status={status.toLowerCase()}
        className={cn(
          "event-ticket-card group relative mx-auto flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-neutral-50 font-sans text-neutral-900 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row",
          className,
        )}
        {...props}
      >
        <div className="relative h-24 w-full shrink-0 overflow-hidden sm:h-auto sm:w-40">
          <img
            src={eventImageSrc}
            alt={eventImageAlt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="event-ticket-card__cover-overlay absolute inset-0 bg-teal-950/55" />
          <div className="absolute inset-0 flex flex-row items-center justify-center gap-2 text-white sm:flex-col sm:gap-0">
            <span className="font-mono text-[10px] tracking-wider uppercase opacity-80">
              {eventDate.month}
            </span>
            <span className="text-3xl leading-none font-light">
              {eventDate.day}
            </span>
          </div>
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col p-4 sm:p-5">
          <div
            aria-hidden="true"
            className="event-ticket-card__perforation absolute inset-y-3 left-0 hidden border-l border-dashed border-neutral-300 sm:block"
          />
          <div
            aria-hidden="true"
            className="event-ticket-card__cutout absolute -top-2 -left-2 hidden size-4 rounded-full bg-white sm:block"
          />
          <div
            aria-hidden="true"
            className="event-ticket-card__cutout absolute -bottom-2 -left-2 hidden size-4 rounded-full bg-white sm:block"
          />

          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="event-ticket-card__category font-mono text-[10px] tracking-widest text-teal-700 uppercase">
              {category ? `AfterHours / ${category}` : "AfterHours / Live"}
            </span>
            <span
              className={cn(
                "event-ticket-card__status rounded-full px-2.5 py-1 text-[10px] leading-none font-semibold",
                statusStyles[status],
              )}
            >
              {statusLabels[status]}
            </span>
          </div>

          <h2 className="event-ticket-card__title mt-1 text-lg leading-snug font-semibold text-neutral-950">
            {eventName}
          </h2>

          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-neutral-600">
            <Clock aria-hidden="true" size={13} />
            <time dateTime={eventDateTime}>
              {eventDate.dateLabel} · {eventDate.timeLabel}
            </time>
          </p>

          <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-xs text-neutral-600 sm:grid-cols-2">
            <p className="flex min-w-0 items-start gap-1.5">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                size={13}
              />
              <span className="break-words">{venue}</span>
            </p>
            <p className="flex min-w-0 items-start gap-1.5">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                size={13}
              />
              <span className="break-words">{location}</span>
            </p>
            {holderName && (
              <p className="flex min-w-0 items-start gap-1.5">
                <UserRound
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                  size={13}
                />
                <span className="break-words">{holderName}</span>
              </p>
            )}
            <p className="flex min-w-0 items-start gap-1.5">
              <Ticket
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                size={13}
              />
              <span>
                {quantity} {quantity === 1 ? "ticket" : "tickets"}
                {ticketType ? ` · ${ticketType}` : ""}
              </span>
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-neutral-200 pt-2 text-xs text-neutral-500">
            <span>Booked {formatDateTime(bookingDate)}</span>
            {totalPrice && <span>Total {totalPrice}</span>}
          </div>

          <div className="event-ticket-card__barcode mt-3 rounded-lg border border-neutral-200 bg-white p-3">
            <BookingBarcode value={bookingId} />
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-neutral-100 pt-2">
              <div className="min-w-0">
                <span className="block font-mono text-[9px] tracking-widest text-neutral-500 uppercase">
                  Booking ID
                </span>
                <code className="block break-all font-mono text-[11px] text-neutral-900">
                  {bookingId}
                </code>
              </div>
              <button
                aria-label="Copy booking ID"
                className="event-ticket-card__copy inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                onClick={() => void handleCopyBookingId()}
                type="button"
              >
                <Copy aria-hidden="true" size={12} />
                Copy
              </button>
            </div>
            {copyFeedback && (
              <p className="mt-1 text-[10px] text-neutral-600" role="status">
                {copyFeedback}
              </p>
            )}
          </div>

          {children && (
            <div className="event-ticket-card__actions mt-3">{children}</div>
          )}
        </div>
      </article>
    );
  },
);

EventTicketCard.displayName = "EventTicketCard";
