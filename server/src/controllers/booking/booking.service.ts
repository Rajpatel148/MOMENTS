
import { Prisma } from "@prisma/client";
import * as bookingRepository from "./booking.repository";
import { myBookingsQuerySchema } from "./booking.validation";
import { AppError } from "../../utils/AppError";
import prisma from "../../utils/prismaInstance";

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


export const cancelBooking = async (
  bookingId: string,
  userId: string
) => {
  return prisma.$transaction(
    async (tx) => {
      // Find only a booking owned by this user.
      const booking = await tx.booking.findFirst({
        where: {
          id: bookingId,
          userId,
        },
        include: {
          event: {
            select: {
              id: true,
              dateTime: true,
            },
          },
        },
      });

      if (!booking) {
        return { type: "NOT_FOUND" as const };
      }

      if (booking.status === "CANCELLED") {
        return { type: "ALREADY_CANCELLED" as const };
      }

      // Cancellation is allowed only before event start.
      if (booking.event.dateTime <= new Date()) {
        return { type: "EVENT_STARTED" as const };
      }

      // Update only if the booking is still confirmed.
      const updateResult = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: "CONFIRMED",
        },
        data: {
          status: "CANCELLED",
        },
      });

      if (updateResult.count === 0) {
        return { type: "ALREADY_CANCELLED" as const };
      }

      // Restore the seats in the same transaction.
      await tx.event.update({
        where: {
          id: booking.eventId,
        },
        data: {
          availableSeats: {
            increment: booking.tickets,
          },
        },
      });

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: {
          id: bookingId,
        },
      });

      const updatedEvent = await tx.event.findUniqueOrThrow({
        where: {
          id: booking.eventId,
        },
        select: {
          availableSeats: true,
        },
      });

      return {
        type: "SUCCESS" as const,
        booking: updatedBooking,
        availableSeats: updatedEvent.availableSeats,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );
};

