import {
  addSeatsSchema,
  bookEventSchema,
  eventIdSchema,
  updateEventSchema,
} from "./events.validation";
import * as eventRepository from "./events.repository";
import { Prisma } from "@prisma/client";

interface GetEventsInput  {
  page: number;
  limit: number;
  role: "USER" | "ADMIN";
}

export const getEvents = async ({
  page,
  limit,
  role,
}: GetEventsInput) => {
  // Validate pagination
  if (!Number.isInteger(page) || page < 1) {
    throw {
      statusCode: 400,
      message: "Page must be a positive integer",
    };
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw {
      statusCode: 400,
      message: "Limit must be between 1 and 100",
    };
  }

  if (role !== "USER" && role !== "ADMIN") {
    throw {
      statusCode: 403,
      message: "You are not authorized to view events",
    };
  }

  return eventRepository.getEvents({
    page,
    limit,
    includePastEvents: role === "ADMIN",
  });
};


interface SearchEventsInput {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateFrom?: unknown;
  dateTo?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  page?: unknown;
  limit?: unknown;
  role: "USER" | "ADMIN";
}

class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
}

const optionalString = (
  value: unknown,
  field: string
): string | undefined => {
  if (value === undefined) return undefined;

  if (typeof value !== "string") {
    throw new AppError(`${field} must be a string`, 400);
  }

  const trimmed = value.trim();

  return trimmed || undefined;
};

const optionalDate = (
  value: unknown,
  field: string
): Date | undefined => {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || value.trim() === "") {
    throw new AppError(`${field} must be a valid date`, 400);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400);
  }

  return date;
};

const optionalPrice = (
  value: unknown,
  field: string
): number | undefined => {
  if (value === undefined) return undefined;

  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    !/^\d+(\.\d+)?$/.test(value.trim())
  ) {
    throw new AppError(`${field} must be a valid non-negative number`, 400);
  }

  const price = Number(value);

  if (!Number.isFinite(price)) {
    throw new AppError(`${field} must be a valid number`, 400);
  }

  return price;
};

const paginationNumber = (
  value: unknown,
  defaultValue: number,
  field: string
): number => {
  if (value === undefined) return defaultValue;

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    throw new AppError(`${field} must be a positive integer`, 400);
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 1) {
    throw new AppError(`${field} must be a positive integer`, 400);
  }

  return number;
};

export const searchEvents = async (input: SearchEventsInput) => {
  const {
    role,
    name,
    venue,
    category,
    dateFrom,
    dateTo,
    minPrice,
    maxPrice,
    page: rawPage,
    limit: rawLimit,
  } = input;

  if (role !== "USER" && role !== "ADMIN") {
    throw new AppError("You are not authorized to search events", 403);
  }

  const filters = {
    name: optionalString(name, "name"),
    venue: optionalString(venue, "venue"),
    category: optionalString(category, "category"),
    dateFrom: optionalDate(dateFrom, "dateFrom"),
    dateTo: optionalDate(dateTo, "dateTo"),
    minPrice: optionalPrice(minPrice, "minPrice"),
    maxPrice: optionalPrice(maxPrice, "maxPrice"),
    page: paginationNumber(rawPage, 1, "page"),
    limit: paginationNumber(rawLimit, 10, "limit"),
  };

  if (filters.limit > 100) {
    throw new AppError("Limit cannot exceed 100", 400);
  }

  if (
    filters.dateFrom &&
    filters.dateTo &&
    filters.dateFrom > filters.dateTo
  ) {
    throw new AppError("dateFrom cannot be later than dateTo", 400);
  }

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new AppError("minPrice cannot be greater than maxPrice", 400);
  }

  return eventRepository.searchEvents({
    ...filters,
    includePastEvents: role === "ADMIN",
  });
};





export const updateEvent = async (
  eventId: string,
  input: unknown
) => {
  // Validate the event database ID (UUID).
  const idResult = eventIdSchema.safeParse(eventId);

  if (!idResult.success) {
    throw new AppError("Invalid event ID", 400);
  }

  // Validate update fields.
  const inputResult = updateEventSchema.safeParse(input);

  if (!inputResult.success) {
    throw new AppError(
      inputResult.error.issues[0]?.message ?? "Invalid update data",
      400
    );
  }

  try {
    const updatedEvent = await eventRepository.updateEvent(
      idResult.data,
      inputResult.data
    );

    if (!updatedEvent) {
      throw new AppError("Event not found", 404);
    }

    return updatedEvent;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (
      error instanceof Error &&
      error.message === "CAPACITY_BELOW_BOOKED_SEATS"
    ) {
      throw new AppError(
        "Total seats cannot be less than already-booked seats",
        400
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "An event with this eventCode already exists",
        409
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new AppError(
        "Event update conflicted with another transaction. Please retry.",
        409
      );
    }

    throw error;
  }
};



export const deleteEvent = async (eventId: string) => {
  const idResult = eventIdSchema.safeParse(eventId);

  if (!idResult.success) {
    throw new AppError("Invalid event ID", 400);
  }

  try {
    // Check whether the event exists.
    const existingEvent = await eventRepository.findEventById(
      idResult.data
    );

    if (!existingEvent) {
      throw new AppError("Event not found", 404);
    }

    // Delete the event.
    await eventRepository.deleteEvent(idResult.data);

    return true;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new AppError(
        "Cannot delete this event because bookings already exist",
        409
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new AppError("Event not found", 404);
    }

    throw error;
  }
};


export const bookEvent = async (
  eventId: string,
  userId: string,
  body: unknown
) => {
  // Validate Event UUID.
  const idResult = eventIdSchema.safeParse(eventId);

  if (!idResult.success) {
    throw new AppError("Invalid event ID", 400);
  }

  // Validate request body.
  const bodyResult = bookEventSchema.safeParse(body);

  if (!bodyResult.success) {
    throw new AppError(
      bodyResult.error.issues[0]?.message || "Invalid booking details",
      400
    );
  }

  try {
    const result = await eventRepository.bookEvent(
      idResult.data,
      userId,
      bodyResult.data.tickets
    );

    switch (result.type) {
      case "NOT_FOUND":
        throw new AppError("Event not found", 404);

      case "PAST_EVENT":
        throw new AppError("Cannot book tickets for a past event", 400);

      case "INSUFFICIENT_SEATS":
        throw new AppError("Not enough seats available", 409);

      case "SUCCESS":
        return {
          booking: result.booking,
          availableSeats: result.availableSeats,
        };
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    // Concurrent transactions may conflict at Serializable isolation.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new AppError(
        "Booking could not be completed due to a concurrent update. Please try again.",
        409
      );
    }

    throw error;
  }
};


export const addSeats = async (
  eventId: string,
  body: unknown
) => {
  // Validate Event UUID.
  const idResult = eventIdSchema.safeParse(eventId);

  if (!idResult.success) {
    throw new AppError("Invalid event ID", 400);
  }

  // Validate seats.
  const bodyResult = addSeatsSchema.safeParse(body);

  if (!bodyResult.success) {
    throw new AppError(
      bodyResult.error.issues[0]?.message || "Invalid seat quantity",
      400
    );
  }

  const updatedEvent = await eventRepository.addSeats(
    idResult.data,
    bodyResult.data.seats
  );

  if (!updatedEvent) {
    throw new AppError("Event not found", 404);
  }

  return updatedEvent;
};
