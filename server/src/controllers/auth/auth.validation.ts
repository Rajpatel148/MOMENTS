
import { z } from "zod";

export const updateAccountSchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100)
    .optional(),

  email: z.string()
    .trim()
    .email("Invalid email address")
    .transform((value) => value.toLowerCase())
    .optional(),

  city: z.string().trim().min(2).max(100).nullable().optional(),

  state: z.string().trim().min(2).max(100).nullable().optional(),

  country: z.string().trim().min(2).max(100).nullable().optional(),
})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);
