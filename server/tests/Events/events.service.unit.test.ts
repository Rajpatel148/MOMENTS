const mockGetEvents = jest.fn();
const mockSearchEvents = jest.fn();
const mockUpdateEvent = jest.fn();
const mockFindEventById = jest.fn();
const mockDeleteEvent = jest.fn();
const mockBookEvent = jest.fn();
const mockAddSeats = jest.fn();

jest.mock("../../src/controllers/events/events.repository", () => ({
  getEvents: mockGetEvents,
  searchEvents: mockSearchEvents,
  updateEvent: mockUpdateEvent,
  findEventById: mockFindEventById,
  deleteEvent: mockDeleteEvent,
  bookEvent: mockBookEvent,
  addSeats: mockAddSeats,
}));

import {
  addSeats,
  bookEvent,
  deleteEvent,
  getEvents,
  searchEvents,
  updateEvent,
} from "../../src/controllers/events/events.service";
import { AppError } from "../../src/utils/AppError";
import { Prisma } from "@prisma/client";

const eventId = "a6c57bb4-318d-43ea-a66a-a54bd23b665d";

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("Database constraint error", {
    code,
    clientVersion: "test",
  });
}

describe("events service unit coverage", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("getEvents", () => {
    it.each([
      [{ page: 0, limit: 10, role: "USER" }, 400],
      [{ page: 1, limit: 101, role: "USER" }, 400],
      [{ page: 1, limit: 10, role: "GUEST" }, 403],
    ])("rejects invalid pagination or role", async (input, statusCode) => {
      await expect(getEvents(input as never)).rejects.toMatchObject({ statusCode });
      expect(mockGetEvents).not.toHaveBeenCalled();
    });

    it("includes past events for administrators", async () => {
      mockGetEvents.mockResolvedValue({ events: [] });
      await getEvents({ page: 1, limit: 10, role: "ADMIN" });
      expect(mockGetEvents).toHaveBeenCalledWith({ page: 1, limit: 10, includePastEvents: true });
    });
  });

  describe("searchEvents", () => {
    it("rejects an unauthorized role", async () => {
      await expect(searchEvents({ role: "GUEST" as never })).rejects.toMatchObject({ statusCode: 403 });
    });

    it.each([
      [{ name: 4 }, "name must be a string"],
      [{ venue: null }, "venue must be a string"],
      [{ category: false }, "category must be a string"],
      [{ dateFrom: "" }, "dateFrom must be a valid date"],
      [{ dateTo: "not-a-date" }, "dateTo must be a valid date"],
      [{ minPrice: "-1" }, "minPrice must be a valid non-negative number"],
      [{ minPrice: "9".repeat(400) }, "minPrice must be a valid number"],
      [{ maxPrice: 20 }, "maxPrice must be a valid non-negative number"],
      [{ page: "1.2" }, "page must be a positive integer"],
      [{ limit: "0" }, "limit must be a positive integer"],
      [{ limit: "101" }, "Limit cannot exceed 100"],
      [{ dateFrom: "2026-03-02", dateTo: "2026-03-01" }, "dateFrom cannot be later than dateTo"],
      [{ minPrice: "20", maxPrice: "10" }, "minPrice cannot be greater than maxPrice"],
    ])("validates search filters %#", async (filters, message) => {
      await expect(searchEvents({ ...filters, role: "USER" } as never)).rejects.toMatchObject({
        message,
        statusCode: 400,
      });
    });

    it("trims filters, parses values, and defaults pagination", async () => {
      mockSearchEvents.mockResolvedValue({ events: [] });
      await searchEvents({
        role: "ADMIN",
        name: "  jazz ",
        dateFrom: "2026-03-01",
        minPrice: "10.50",
      });

      expect(mockSearchEvents).toHaveBeenCalledWith(expect.objectContaining({
        name: "jazz",
        dateFrom: new Date("2026-03-01"),
        minPrice: 10.5,
        page: 1,
        limit: 10,
        includePastEvents: true,
      }));
    });

    it("treats whitespace-only optional string filters as omitted", async () => {
      mockSearchEvents.mockResolvedValue({ events: [] });
      await searchEvents({ role: "USER", name: "   " });
      expect(mockSearchEvents).toHaveBeenCalledWith(expect.objectContaining({ name: undefined }));
    });
  });

  describe("updateEvent", () => {
    it("rejects invalid event IDs and empty update payloads", async () => {
      await expect(updateEvent("bad-id", { name: "New" })).rejects.toMatchObject({ statusCode: 400 });
      await expect(updateEvent(eventId, {})).rejects.toBeInstanceOf(AppError);
    });

    it("uses the fallback when update validation has no issue message", async () => {
      const validation = require("../../src/controllers/events/events.validation");
      const spy = jest.spyOn(validation.updateEventSchema, "safeParse").mockReturnValueOnce({
        success: false,
        error: { issues: [] },
      } as never);
      await expect(updateEvent(eventId, { name: "New" })).rejects.toMatchObject({ message: "Invalid update data" });
      spy.mockRestore();
    });

    it("returns the updated event", async () => {
      mockUpdateEvent.mockResolvedValue({ id: eventId });
      await expect(updateEvent(eventId, { name: "Updated" })).resolves.toEqual({ id: eventId });
    });

    it("maps missing events and repository errors", async () => {
      mockUpdateEvent.mockResolvedValue(null);
      await expect(updateEvent(eventId, { name: "Updated" })).rejects.toMatchObject({ statusCode: 404 });
      mockUpdateEvent.mockRejectedValue(new Error("CAPACITY_BELOW_BOOKED_SEATS"));
      await expect(updateEvent(eventId, { name: "Updated" })).rejects.toMatchObject({ statusCode: 400 });
      mockUpdateEvent.mockRejectedValue(prismaError("P2002"));
      await expect(updateEvent(eventId, { name: "Updated" })).rejects.toMatchObject({ statusCode: 409 });
      mockUpdateEvent.mockRejectedValue(prismaError("P2034"));
      await expect(updateEvent(eventId, { name: "Updated" })).rejects.toMatchObject({ statusCode: 409 });
      const unknownError = new Error("unexpected update failure");
      mockUpdateEvent.mockRejectedValue(unknownError);
      await expect(updateEvent(eventId, { name: "Updated" })).rejects.toBe(unknownError);
    });
  });

  describe("deleteEvent", () => {
    it("validates IDs and handles missing events", async () => {
      await expect(deleteEvent("bad-id")).rejects.toMatchObject({ statusCode: 400 });
      mockFindEventById.mockResolvedValue(null);
      await expect(deleteEvent(eventId)).rejects.toMatchObject({ statusCode: 404 });
    });

    it("deletes existing events and maps foreign key errors", async () => {
      mockFindEventById.mockResolvedValue({ id: eventId });
      mockDeleteEvent.mockResolvedValue(undefined);
      await expect(deleteEvent(eventId)).resolves.toBe(true);
      mockDeleteEvent.mockRejectedValue(prismaError("P2003"));
      await expect(deleteEvent(eventId)).rejects.toMatchObject({ statusCode: 409 });
      mockDeleteEvent.mockRejectedValue(prismaError("P2025"));
      await expect(deleteEvent(eventId)).rejects.toMatchObject({ statusCode: 404 });
      const unknownError = new Error("unexpected delete failure");
      mockDeleteEvent.mockRejectedValue(unknownError);
      await expect(deleteEvent(eventId)).rejects.toBe(unknownError);
    });
  });

  describe("bookEvent", () => {
    it("validates the event ID and booking body", async () => {
      await expect(bookEvent("bad-id", "user-1", { tickets: 1 })).rejects.toMatchObject({ statusCode: 400 });
      await expect(bookEvent(eventId, "user-1", {})).rejects.toBeInstanceOf(AppError);
      await expect(bookEvent(eventId, "user-1", { tickets: "1" })).rejects.toBeInstanceOf(AppError);
    });

    it("uses a fallback when a booking validation issue has no message", async () => {
      const schema = require("../../src/controllers/events/events.validation").bookEventSchema;
      const spy = jest.spyOn(schema, "safeParse").mockReturnValueOnce({
        success: false,
        error: { issues: [] },
      } as never);
      await expect(bookEvent(eventId, "user-1", { tickets: 1 })).rejects.toMatchObject({
        message: "Invalid booking details",
      });
      spy.mockRestore();
    });

    it.each([
      ["NOT_FOUND", 404],
      ["PAST_EVENT", 400],
      ["INSUFFICIENT_SEATS", 409],
    ])("maps %s result", async (type, statusCode) => {
      mockBookEvent.mockResolvedValue({ type });
      await expect(bookEvent(eventId, "user-1", { tickets: 1 })).rejects.toMatchObject({ statusCode });
    });

    it("returns a successful booking result", async () => {
      const booking = { id: "booking-1" };
      mockBookEvent.mockResolvedValue({ type: "SUCCESS", booking, availableSeats: 8 });
      await expect(bookEvent(eventId, "user-1", { tickets: 2 })).resolves.toEqual({ booking, availableSeats: 8 });
    });

    it("maps serializable transaction conflicts", async () => {
      mockBookEvent.mockRejectedValue(prismaError("P2034"));
      await expect(bookEvent(eventId, "user-1", { tickets: 1 })).rejects.toMatchObject({ statusCode: 409 });
      const unknownError = new Error("unexpected booking failure");
      mockBookEvent.mockRejectedValue(unknownError);
      await expect(bookEvent(eventId, "user-1", { tickets: 1 })).rejects.toBe(unknownError);
    });
  });

  describe("addSeats", () => {
    it("validates IDs and seat quantities", async () => {
      await expect(addSeats("bad-id", { seats: 1 })).rejects.toMatchObject({ statusCode: 400 });
      await expect(addSeats(eventId, {})).rejects.toMatchObject({ message: "Number of seats is required" });
      await expect(addSeats(eventId, { seats: "1" })).rejects.toMatchObject({ message: "Seats must be a number" });
      await expect(addSeats(eventId, { seats: 0 })).rejects.toBeInstanceOf(AppError);
    });

    it("uses a fallback when a seat validation issue has no message", async () => {
      const schema = require("../../src/controllers/events/events.validation").addSeatsSchema;
      const spy = jest.spyOn(schema, "safeParse").mockReturnValueOnce({
        success: false,
        error: { issues: [] },
      } as never);
      await expect(addSeats(eventId, { seats: 1 })).rejects.toMatchObject({
        message: "Invalid seat quantity",
      });
      spy.mockRestore();
    });

    it("returns the updated event or reports a missing event", async () => {
      mockAddSeats.mockResolvedValue({ id: eventId });
      await expect(addSeats(eventId, { seats: 2 })).resolves.toEqual({ id: eventId });
      mockAddSeats.mockResolvedValue(null);
      await expect(addSeats(eventId, { seats: 2 })).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
