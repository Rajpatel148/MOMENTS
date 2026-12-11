-- This is an empty migration.ALTER TABLE "events"
ADD CONSTRAINT "events_seats_valid"
CHECK (
    "totalSeats" >= 0
    AND "availableSeats" >= 0
    AND "availableSeats" <= "totalSeats"
);

ALTER TABLE "events"
ADD CONSTRAINT "events_ticket_price_valid"
CHECK ("ticketPrice" >= 0);

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_tickets_positive"
CHECK ("tickets" >= 1);

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_prices_valid"
CHECK (
    "unitPrice" >= 0
    AND "totalPrice" >= 0
);