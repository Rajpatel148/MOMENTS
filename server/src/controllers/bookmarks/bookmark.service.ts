import { Prisma } from "@prisma/client";
import prisma from "../../utils/prismaInstance";
import { AppError } from "../../utils/AppError";
import {
  eventIdSchema,
  myBookmarksQuerySchema,
} from "./bookmark.validation";

const parseEventId = (eventId: string) => {
  const result = eventIdSchema.safeParse(eventId);
  if (!result.success) {
    throw new AppError("Invalid event ID", 400);
  }
  return result.data;
};

export const createBookmark = async (userId: string, rawEventId: string) => {
  const eventId = parseEventId(rawEventId);
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  try {
    return await prisma.eventBookmark.create({
      data: { userId, eventId },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("Event is already bookmarked", 409);
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new AppError("Event not found", 404);
    }

    throw error;
  }
};

export const deleteBookmark = async (userId: string, rawEventId: string) => {
  const eventId = parseEventId(rawEventId);
  const result = await prisma.eventBookmark.deleteMany({
    where: { userId, eventId },
  });

  if (result.count === 0) {
    throw new AppError("Bookmark not found", 404);
  }

  return { eventId };
};

export const getMyBookmarks = async (userId: string, query: unknown) => {
  const queryResult = myBookmarksQuerySchema.safeParse(query);
  if (!queryResult.success) {
    throw new AppError(
      queryResult.error.issues[0]?.message ?? "Invalid pagination parameters",
      400,
    );
  }

  const { page, limit } = queryResult.data;
  const where = { userId };
  const skip = (page - 1) * limit;

  const [bookmarks, total] = await prisma.$transaction([
    prisma.eventBookmark.findMany({
      where,
      include: { event: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
    }),
    prisma.eventBookmark.count({ where }),
  ]);

  return {
    bookmarks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getBookmarkStatus = async (
  userId: string,
  rawEventId: string,
) => {
  const eventId = parseEventId(rawEventId);
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      bookmarks: {
        where: { userId },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return { isBookmarked: event.bookmarks.length > 0 };
};
