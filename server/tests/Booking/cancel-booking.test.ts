
import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";


describe("POST /api/bookings/:id/cancel", () => {
  let userToken: string;
  let anotherUserToken: string;
  let userId: string;
  let anotherUserId: string;

  beforeAll(async () => {
    const user = await createTestUser();
    const anotherUser = await createTestUser();

    userId = user.user.id;
    anotherUserId = anotherUser.user.id;

    userToken = user.token;
    anotherUserToken = anotherUser.token;
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  const createEvent = async (overrides: Record<string, any> = {}) => {
    return prisma.event.create({
      data: {
        eventCode: `CANCEL-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`,
        name: "Developer Conference",
        venue: "Ahmedabad Convention Centre",
        category: "CONFERENCE",
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 100,
        availableSeats: 90,
        ...overrides,
      },
    });
  };

  const createBooking = async (
    bookingUserId: string,
    overrides: {
      tickets?: number;
      status?: "CONFIRMED" | "CANCELLED";
      eventDate?: Date;
    } = {}
  ) => {
    const tickets = overrides.tickets ?? 2;

    const event = await createEvent({
      totalSeats: 100,
      availableSeats: 100 - tickets,
      ...(overrides.eventDate
        ? { dateTime: overrides.eventDate }
        : {}),
    });

    const booking = await prisma.booking.create({
      data: {
        userId: bookingUserId,
        eventId: event.id,
        tickets,
        unitPrice: 500,
        totalPrice: 500 * tickets,
        status: overrides.status ?? "CONFIRMED",
      },
    });

    return { event, booking };
  };

  const cancelAsUser = (bookingId: string) =>
    request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

  const cancelAsAnotherUser = (bookingId: string) =>
    request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${anotherUserToken}`);

  describe("Authentication", () => {
    it("should return 401 when token is missing", async () => {
      const { booking } = await createBooking(userId);

      const response = await request(app).post(
        `/api/bookings/${booking.id}/cancel`
      );

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const { booking } = await createBooking(userId);

      const response = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });
  });

  describe("Booking ID validation", () => {
    it("should return 400 for an invalid booking UUID", async () => {
      const response = await cancelAsUser("invalid-booking-id");

      expect(response.status).toBe(400);
    });

    it("should return 404 when the booking does not exist", async () => {
      const response = await cancelAsUser(
        "550e8400-e29b-41d4-a716-446655440000"
      );

      expect(response.status).toBe(404);
    });
  });

  describe("Booking ownership", () => {
    it("should return 404 when another user tries to cancel the booking", async () => {
      const { booking } = await createBooking(userId);

      const response = await cancelAsAnotherUser(booking.id);

      expect(response.status).toBe(404);

      const unchangedBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
      });

      expect(unchangedBooking?.status).toBe("CONFIRMED");
    });

    it("should not restore seats when another user attempts cancellation", async () => {
      const { event, booking } = await createBooking(userId, {
        tickets: 2,
      });

      await cancelAsAnotherUser(booking.id);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(98);
    });
  });

  describe("Successful cancellation", () => {
    it("should allow the booking owner to cancel their booking", async () => {
      const { booking } = await createBooking(userId);

      const response = await cancelAsUser(booking.id);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe(
        "Booking cancelled successfully"
      );
    });

    it("should change booking status to CANCELLED", async () => {
      const { booking } = await createBooking(userId);

      await cancelAsUser(booking.id);

      const updatedBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
      });

      expect(updatedBooking?.status).toBe("CANCELLED");
    });

    it("should restore the booked tickets to available seats", async () => {
      const { event, booking } = await createBooking(userId, {
        tickets: 3,
      });

      await cancelAsUser(booking.id);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(100);
    });

    it("should preserve the booking record after cancellation", async () => {
      const { booking } = await createBooking(userId);

      await cancelAsUser(booking.id);

      const savedBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
      });

      expect(savedBooking).not.toBeNull();
      expect(savedBooking?.status).toBe("CANCELLED");
    });

    it("should preserve the original booking price", async () => {
      const { booking } = await createBooking(userId, {
        tickets: 2,
      });

      await cancelAsUser(booking.id);

      const savedBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
      });

      expect(Number(savedBooking?.unitPrice)).toBe(500);
      expect(Number(savedBooking?.totalPrice)).toBe(1000);
    });

    it("should return the updated booking in the response", async () => {
      const { booking } = await createBooking(userId);

      const response = await cancelAsUser(booking.id);

      expect(response.status).toBe(200);
      expect(response.body.data.booking.id).toBe(booking.id);
      expect(response.body.data.booking.status).toBe("CANCELLED");
      expect(response.body.data.availableSeats).toBe(100);
    });
  });

  describe("Repeated cancellation", () => {
    it("should return 409 when the booking is already cancelled", async () => {
      const { booking } = await createBooking(userId, {
        status: "CANCELLED",
      });

      const response = await cancelAsUser(booking.id);

      expect(response.status).toBe(409);
    });

    it("should not restore seats again when cancellation is attempted twice", async () => {
      const { event, booking } = await createBooking(userId, {
        tickets: 2,
      });

      const firstResponse = await cancelAsUser(booking.id);
      const secondResponse = await cancelAsUser(booking.id);

      expect(firstResponse.status).toBe(200);
      expect(secondResponse.status).toBe(409);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(100);
    });
  });

  describe("Event date restrictions", () => {
    it("should return 400 when the event has already started", async () => {
      const { booking } = await createBooking(userId, {
        eventDate: new Date(Date.now() - 60 * 60 * 1000),
      });

      const response = await cancelAsUser(booking.id);

      expect(response.status).toBe(400);
    });

    it("should not change booking status when the event has already started", async () => {
      const { booking } = await createBooking(userId, {
        eventDate: new Date(Date.now() - 60 * 60 * 1000),
      });

      await cancelAsUser(booking.id);

      const updatedBooking = await prisma.booking.findUnique({
        where: { id: booking.id },
      });

      expect(updatedBooking?.status).toBe("CONFIRMED");
    });

    it("should not restore seats when the event has already started", async () => {
      const { event, booking } = await createBooking(userId, {
        tickets: 2,
        eventDate: new Date(Date.now() - 60 * 60 * 1000),
      });

      await cancelAsUser(booking.id);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(98);
    });
  });
});
