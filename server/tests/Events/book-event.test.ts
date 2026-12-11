
import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("POST /api/events/:id/book", () => {
  let userToken: string;
  let adminToken: string;
  let userId: string;

 beforeAll(async () => {
    const user = await createTestUser();
    const admin = await createTestAdmin();
    userToken = user.token;
    adminToken = admin.token;
    userId = user.user.id;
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
        eventCode: `BOOK-${Date.now()}-${Math.random()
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
        availableSeats: 100,
        ...overrides,
      },
    });
  };

  const bookAsUser = (eventId: string, body: object) =>
    request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(body);

  describe("Authentication and authorization", () => {
    it("should return 401 when token is missing", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 2 });

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", "Bearer invalid-token")
        .send({ tickets: 2 });

      expect(response.status).toBe(401);
    });

    it("should return 403 when ADMIN attempts to book tickets", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(403);
    });
  });

  describe("Event ID validation", () => {
    it("should return 400 for an invalid event UUID", async () => {
      const response = await bookAsUser("invalid-event-id", {
        tickets: 2,
      });

      expect(response.status).toBe(400);
    });

    it("should return 404 when the event does not exist", async () => {
      const response = await bookAsUser(
        "550e8400-e29b-41d4-a716-446655440000",
        { tickets: 2 }
      );

      expect(response.status).toBe(404);
    });
  });

  describe("Ticket quantity validation", () => {
    it("should return 400 when tickets is missing", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, {});

      expect(response.status).toBe(400);
    });

    it("should return 400 when tickets is zero", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, { tickets: 0 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when tickets is negative", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, { tickets: -2 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when tickets is not an integer", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, { tickets: 1.5 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when tickets is a string", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, { tickets: "2" });

      expect(response.status).toBe(400);
    });
  });

  describe("Successful booking", () => {
    it("should successfully book tickets", async () => {
      const event = await createEvent();

      const response = await bookAsUser(event.id, { tickets: 2 });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.booking.tickets).toBe(2);
    });

    it("should create a booking for the authenticated user", async () => {
      const event = await createEvent();

      await bookAsUser(event.id, { tickets: 2 });

      const booking = await prisma.booking.findFirst({
        where: {
          eventId: event.id,
          userId,
        },
      });

      expect(booking).not.toBeNull();
      expect(booking?.tickets).toBe(2);
      expect(booking?.status).toBe("CONFIRMED");
    });

    it("should decrease available seats by the booked quantity", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 100,
      });

      await bookAsUser(event.id, { tickets: 2 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(98);
    });

    it("should calculate the total booking price correctly", async () => {
      const event = await createEvent({
        ticketPrice: 500,
      });

      const response = await bookAsUser(event.id, { tickets: 3 });

      expect(Number(response.body.data.booking.unitPrice)).toBe(500);
      expect(Number(response.body.data.booking.totalPrice)).toBe(1500);
    });

    it("should allow booking all remaining seats", async () => {
      const event = await createEvent({
        totalSeats: 5,
        availableSeats: 5,
      });

      const response = await bookAsUser(event.id, { tickets: 5 });

      expect(response.status).toBe(201);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(0);
    });
  });

  describe("Seat availability", () => {
    it("should return 409 when requested tickets exceed available seats", async () => {
      const event = await createEvent({
        totalSeats: 5,
        availableSeats: 2,
      });

      const response = await bookAsUser(event.id, { tickets: 3 });

      expect(response.status).toBe(409);
    });

    it("should not decrease seats when booking fails", async () => {
      const event = await createEvent({
        totalSeats: 5,
        availableSeats: 2,
      });

      await bookAsUser(event.id, { tickets: 3 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(2);
    });

    it("should not create a booking when seats are insufficient", async () => {
      const event = await createEvent({
        totalSeats: 5,
        availableSeats: 2,
      });

      await bookAsUser(event.id, { tickets: 3 });

      const booking = await prisma.booking.findFirst({
        where: {
          eventId: event.id,
          userId,
        },
      });

      expect(booking).toBeNull();
    });

    it("should return 409 when no seats are available", async () => {
      const event = await createEvent({
        totalSeats: 5,
        availableSeats: 0,
      });

      const response = await bookAsUser(event.id, { tickets: 1 });

      expect(response.status).toBe(409);
    });
  });

  describe("Event date validation", () => {
    it("should prevent booking a past event", async () => {
      const event = await createEvent({
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      const response = await bookAsUser(event.id, { tickets: 2 });

      expect(response.status).toBe(400);
    });
  });
});
