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