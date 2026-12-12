import { Request, RequestHandler, Response } from "express";

import { ApiResponse, createResponse } from "../../utils/apiResponse";
import prisma from "../../utils/prismaInstance";
import { Prisma } from "@prisma/client";
import * as eventService from "./events.service";
import type { AuthenticatedUser } from "../../middleware/auth.middleware";

interface CreateEventRequest {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  city?: string;
  state?: string;
  country?: string;
  ticketPrice?: number;
  totalSeats?: number;
}

const respondWithServiceError = (
  res: Response<ApiResponse>,
  error: unknown,
  operation: string,
): void => {
  const serviceError = error as {
    statusCode?: unknown;
    message?: unknown;
  };
  const statusCode =
    typeof serviceError.statusCode === "number" &&
    Number.isInteger(serviceError.statusCode) &&
    serviceError.statusCode >= 400 &&
    serviceError.statusCode < 600
      ? serviceError.statusCode
      : 500;
  const message =
    statusCode !== 500 && typeof serviceError.message === "string"
      ? serviceError.message
      : `Something went wrong while ${operation}`;

  if (statusCode === 500) {
    console.error(`${operation} Controller Error:`, error);
  }

  res.status(statusCode).json(createResponse(false, message, null));
};

export const createEvent: RequestHandler<
  unknown,
  ApiResponse,
  CreateEventRequest,
  unknown
> = async (req, res) => {
  const {
    eventCode,
    name,
    venue,
    category,
    dateTime,
    city,
    state,
    country,
    ticketPrice,
    totalSeats,
  } = req.body;

  if (
    typeof eventCode !== "string" ||
    !eventCode.trim() ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof venue !== "string" ||
    !venue.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof dateTime !== "string" ||
    typeof city !== "string" ||
    !city.trim() ||
    typeof state !== "string" ||
    !state.trim() ||
    typeof country !== "string" ||
    !country.trim() ||
    typeof ticketPrice !== "number" ||
    !Number.isFinite(ticketPrice) ||
    ticketPrice < 0 ||
    typeof totalSeats !== "number" ||
    !Number.isInteger(totalSeats) ||
    totalSeats < 0
  ) {
    res
      .status(400)
      .json(createResponse(false, "Invalid or missing event details", null));
    return;
  }

  const parsedDateTime = new Date(dateTime);
  if (Number.isNaN(parsedDateTime.getTime())) {
    res.status(400).json(createResponse(false, "Invalid event date", null));
    return;
  }

  const normalizedEventCode = eventCode.trim();

  try {
    const existingEvent = await prisma.event.findUnique({
      where: { eventCode: normalizedEventCode },
      select: { id: true },
    });

    if (existingEvent) {
      res
        .status(409)
        .json(
          createResponse(
            false,
            "An event with this event code already exists",
            null,
          ),
        );
      return;
    }

    const event = await prisma.event.create({
      data: {
        eventCode: normalizedEventCode,
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        dateTime: parsedDateTime,
        city: city.trim(),
        state: state.trim(),
        country: country.trim(),
        ticketPrice,
        totalSeats,
        availableSeats: totalSeats,
      },
    });

    res
      .status(201)
      .json(createResponse(true, "Event created successfully", event));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res
        .status(409)
        .json(
          createResponse(
            false,
            "An event with this event code already exists",
            null,
          ),
        );
      return;
    }

    console.error("Create Event Controller Error:", error);
    res
      .status(500)
      .json(
        createResponse(
          false,
          "Something went wrong while creating the event",
          null,
        ),
      );
  }
};

export const getUpcomingEvents: RequestHandler<unknown, ApiResponse> = async (
  req,
  res,
) => {
  const { page: pageQuery, limit: limitQuery } = req.query;
  const page = Number(pageQuery ?? 1);
  const limit = Number(limitQuery ?? 10);
  const role =
    (req as Request & { user?: AuthenticatedUser }).user?.role ?? "USER";

  try {
    const result = await eventService.getEvents({
      page,
      limit,
      role,
    });

    res
      .status(200)
      .json(createResponse(true, "Events fetched successfully", result));
  } catch (error) {
    respondWithServiceError(res, error, "retrieving events");
  }
};

export const searchEvents: RequestHandler<unknown, ApiResponse> = async (
  req,
  res,
) => {
  const role =
    (req as Request & { user?: AuthenticatedUser }).user?.role ?? "USER";

  try {
    const result = await eventService.searchEvents({
      name: req.query.name,
      venue: req.query.venue,
      category: req.query.category,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      page: req.query.page,
      limit: req.query.limit,
      role,
    });

    res
      .status(200)
      .json(
        createResponse(true, "Events search completed successfully", result),
      );
  } catch (error) {
    respondWithServiceError(res, error, "searching events");
  }
};

export const updateEvent: RequestHandler<
  { id: string },
  ApiResponse,
  unknown
> = async (req, res) => {
  try {
    const updatedEvent = await eventService.updateEvent(
      req.params.id,
      req.body,
    );

    res
      .status(200)
      .json(createResponse(true, "Event updated successfully", updatedEvent));
  } catch (error) {
    respondWithServiceError(res, error, "updating event");
  }
};

export const deleteEvent: RequestHandler<
  { id: string },
  ApiResponse,
  unknown
> = async (req, res) => {
  try {
    const deleteEvent = await eventService.deleteEvent(req.params.id);

    res
      .status(200)
      .json(createResponse(true, "Event deleted successfully", deleteEvent));
  } catch (error) {
    respondWithServiceError(res, error, "deleting event");
  }
};

export const bookEvent: RequestHandler<
  { id: string },
  ApiResponse,
  unknown
> = async (req, res) => {
  const userId = (req as typeof req & { user: AuthenticatedUser }).user.id;

  try {
    const result = await eventService.bookEvent(
      req.params.id,
      userId,
      req.body,
    );

    res
      .status(201)
      .json(createResponse(true, "Tickets booked successfully", result));
  } catch (error) {
    respondWithServiceError(res, error, "booking tickets");
  }
};

export const addSeats: RequestHandler<
  { id: string },
  ApiResponse,
  unknown
> = async (req, res) => {
  try {
    const eventId = req.params.id;

    const updatedEvent = await eventService.addSeats(eventId, req.body);
    res
      .status(200)
      .json(createResponse(true, "Seats added successfully", updatedEvent));
  } catch (error) {
    respondWithServiceError(res, error, "adding seats");
  }
};
