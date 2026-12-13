import { z } from "zod";

export const eventIdSchema = z.string().uuid("Invalid event ID");

export const myBookmarksQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  })
  .strict();
