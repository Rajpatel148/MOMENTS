
import { z } from "zod";

export const eventIdSchema = z.string().uuid("Invalid event ID");

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),

    dateTime: z.coerce.date().optional(),

    city: z.string().trim().min(1).optional(),
    state: z.string().trim().min(1).optional(),
    country: z.string().trim().min(1).optional(),

    ticketPrice: z.number().finite().nonnegative().optional(),

    totalSeats: z.number().int().positive().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field is required" }
  );

export type UpdateEventInput = z.infer<typeof updateEventSchema>;



export const bookEventSchema = z.object({
  tickets: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Number of tickets is required"
          : "Tickets must be a number",
    })
    .int("Tickets must be an integer")
    .positive("Tickets must be greater than zero"),
}).strict();



export const addSeatsSchema = z.object({
  seats: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Number of seats is required"
          : "Seats must be a number",
    })
    .int("Seats must be a whole number")
    .positive("Seats must be at least 1"),
}).strict();


