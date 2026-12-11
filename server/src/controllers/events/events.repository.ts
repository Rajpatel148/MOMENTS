import { Prisma } from "@prisma/client";
import prisma from "../../utils/prismaInstance";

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