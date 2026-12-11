
import * as eventRepository from "./events.repository";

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