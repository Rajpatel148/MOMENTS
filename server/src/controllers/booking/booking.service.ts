
import { Prisma } from "@prisma/client";
import * as bookingRepository from "./booking.repository";
import { myBookingsQuerySchema } from "./booking.validation";
import { AppError } from "../../utils/AppError";

export const getMyBookings = async (
  userId: string,
  query: unknown
) => {
  if (!userId) {
    throw new AppError("Unauthorized user", 401);
  }

  const queryResult = myBookingsQuerySchema.safeParse(query);

  if (!queryResult.success) {
    throw new AppError(
      queryResult.error.issues[0]?.message ||
        "Invalid pagination parameters",
      400
    );
  }

  const { page, limit } = queryResult.data;

  return bookingRepository.getMyBookings({
    userId,
    page,
    limit,
  });
};
