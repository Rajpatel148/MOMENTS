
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
