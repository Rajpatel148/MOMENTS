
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
