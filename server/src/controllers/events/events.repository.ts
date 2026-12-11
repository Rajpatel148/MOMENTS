import { Prisma } from "@prisma/client";
import prisma from "../../utils/prismaInstance";
import { UpdateEventInput } from "./events.validation";
interface GetEventsParams  {
  page: number;
  limit: number;
  includePastEvents: boolean;
}
export const getEvents = async ({
  page,
  limit,
  includePastEvents,
}: GetEventsParams) => {
  const skip = (page - 1) * limit;

  // Admin: no date filter.
  // User: only upcoming events.
  const where = includePastEvents
    ? {}
    : {
        dateTime: {
          gt: new Date(),
        },
      };

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: {
        dateTime: "asc",
      },
      skip,
      take: limit,
    }),

    prisma.event.count({
      where,
    }),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};


// Event Search Logic
export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
  page: number;
  limit: number;
  includePastEvents: boolean;
}

export const searchEvents = async (params: EventSearchParams) => {
  const {
    name,
    venue,
    category,
    dateFrom,
    dateTo,
    minPrice,
    maxPrice,
    page,
    limit,
    includePastEvents,
  } = params;

  const where: Prisma.EventWhereInput = {
    AND: [
      // USER sees upcoming events only.
      ...(includePastEvents
        ? []
        : [{ dateTime: { gt: new Date() } }]),

      ...(name
        ? [{
            name: {
              contains: name,
              mode: "insensitive" as const,
            },
          }]
        : []),

      ...(venue
        ? [{
            venue: {
              contains: venue,
              mode: "insensitive" as const,
            },
          }]
        : []),

      ...(category
        ? [{
            category: {
              equals: category,
              mode: "insensitive" as const,
            },
          }]
        : []),

      ...(dateFrom || dateTo
        ? [{
            dateTime: {
              ...(dateFrom && { gte: dateFrom }),
              ...(dateTo && { lte: dateTo }),
            },
          }]
        : []),

      ...(minPrice !== undefined || maxPrice !== undefined
        ? [{
            ticketPrice: {
              ...(minPrice !== undefined && { gte: minPrice }),
              ...(maxPrice !== undefined && { lte: maxPrice }),
            },
          }]
        : []),
    ],
  };

  const skip = (page - 1) * limit;

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: {
        dateTime: "asc",
      },
      skip,
      take: limit,
    }),

    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};




export const updateEvent = async (
  eventId: string,
  data: UpdateEventInput
) => {
  return prisma.$transaction(
    async (tx) => {
      const existingEvent = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!existingEvent) {
        return null;
      }

      const bookedSeats =
        existingEvent.totalSeats - existingEvent.availableSeats;

      // Only calculate new availability if capacity is changed.
      let availableSeats = existingEvent.availableSeats;

      if (data.totalSeats !== undefined) {
        if (data.totalSeats < bookedSeats) {
          throw new Error("CAPACITY_BELOW_BOOKED_SEATS");
        }

        availableSeats = data.totalSeats - bookedSeats;
      }

      const updateData: Prisma.EventUpdateInput = {
        ...(data.eventCode !== undefined && {
          eventCode: data.eventCode,
        }),
        ...(data.name !== undefined && {
          name: data.name,
        }),
        ...(data.venue !== undefined && {
          venue: data.venue,
        }),
        ...(data.category !== undefined && {
          category: data.category,
        }),
        ...(data.dateTime !== undefined && {
          dateTime: data.dateTime,
        }),
        ...(data.city !== undefined && {
          city: data.city,
        }),
        ...(data.state !== undefined && {
          state: data.state,
        }),
        ...(data.country !== undefined && {
          country: data.country,
        }),
        ...(data.ticketPrice !== undefined && {
          ticketPrice: new Prisma.Decimal(data.ticketPrice),
        }),
        ...(data.totalSeats !== undefined && {
          totalSeats: data.totalSeats,
          availableSeats,
        }),
      };

      return tx.event.update({
        where: { id: eventId },
        data: updateData,
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );
};



export const deleteEvent = async (eventId: string) => {

  return prisma.event.delete({
    where: {
      id: eventId,
    },
  });
};


export const findEventById = async (eventId: string) => {
  return prisma.event.findUnique({
    where: { id: eventId },
  });
};

export const bookEvent = async (
  eventId: string,
  userId: string,
  tickets: number
) => {
  return prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        return { type: "NOT_FOUND" as const };
      }

      if (event.dateTime <= new Date()) {
        return { type: "PAST_EVENT" as const };
      }

      // Atomic seat reservation.
      const seatUpdate = await tx.event.updateMany({
        where: {
          id: eventId,
          availableSeats: {
            gte: tickets,
          },
          dateTime: {
            gt: new Date(),
          },
        },
        data: {
          availableSeats: {
            decrement: tickets,
          },
        },
      });

      if (seatUpdate.count === 0) {
        return { type: "INSUFFICIENT_SEATS" as const };
      }

      const unitPrice = new Prisma.Decimal(event.ticketPrice);
      const totalPrice = unitPrice.mul(tickets);

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPrice,
          totalPrice,
          status: "CONFIRMED",
        },
      });

      const updatedEvent = await tx.event.findUniqueOrThrow({
        where: { id: eventId },
        select: {
          availableSeats: true,
        },
      });

      return {
        type: "SUCCESS" as const,
        booking,
        availableSeats: updatedEvent.availableSeats,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );
};


export const addSeats = async (
  eventId: string,
  seats: number
) => {
  const result = await prisma.event.updateMany({
    where: {
      id: eventId,
    },
    data: {
      totalSeats: {
        increment: seats,
      },
      availableSeats: {
        increment: seats,
      },
    },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.event.findUnique({
    where: { id: eventId },
  });
};
