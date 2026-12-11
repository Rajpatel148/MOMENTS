
import { Prisma } from "@prisma/client";
import prisma from "../../utils/prismaInstance";

interface GetMyBookingsParams {
  userId: string;
  page: number;
  limit: number;
}

export const getMyBookings = async ({
  userId,
  page,
  limit,
}: GetMyBookingsParams) => {
  const skip = (page - 1) * limit;

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where: {
        userId,
      },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            dateTime: true,
            city: true,
            state: true,
            country: true,
            ticketPrice: true,
          },
        },
      },
      orderBy: [
        {
          bookedAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      skip,
      take: limit,
    }),

    prisma.booking.count({
      where: {
        userId,
      },
    }),
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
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
