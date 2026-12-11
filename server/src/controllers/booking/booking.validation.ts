import { z } from "zod";

export const myBookingsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  })
  .strict();

export const bookingIdSchema = z.string().uuid("Invalid booking ID");
