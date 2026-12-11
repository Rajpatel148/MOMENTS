import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("POST /api/events/:id/add-seats", () => {
  let adminToken: string;
  let userToken: string;
  beforeAll(async () => {
    const user = await createTestUser();
    const admin = await createTestAdmin();
    userToken = user.token;
    adminToken = admin.token;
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
        eventCode: `SEATS-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: "Developer Conference",
        venue: "Ahmedabad Convention Centre",
        category: "CONFERENCE",
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 100,
        availableSeats: 60,
        ...overrides,
      },
    });
  };

  const addSeatsAsAdmin = (eventId: string, body: object) =>
    request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(body);

  describe("Authentication and authorization", () => {
    it("should return 401 when token is missing", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 50 });

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", "Bearer invalid-token")
        .send({ seats: 50 });

      expect(response.status).toBe(401);
    });

    it("should return 403 when USER tries to add seats", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats: 50 });

      expect(response.status).toBe(403);
    });
  });

  describe("Event ID validation", () => {
    it("should return 400 for an invalid event UUID", async () => {
      const response = await addSeatsAsAdmin("invalid-id", {
        seats: 50,
      });

      expect(response.status).toBe(400);
    });

    it("should return 404 when the event does not exist", async () => {
      const response = await addSeatsAsAdmin(
        "550e8400-e29b-41d4-a716-446655440000",
        { seats: 50 },
      );

      expect(response.status).toBe(404);
    });
  });

  describe("Seat quantity validation", () => {
    it("should return 400 when seats is missing", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, {});

      expect(response.status).toBe(400);
    });

    it("should return 400 when seats is zero", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, { seats: 0 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when seats is negative", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, { seats: -10 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when seats is a decimal", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, { seats: 10.5 });

      expect(response.status).toBe(400);
    });

    it("should return 400 when seats is a string", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, { seats: "50" });

      expect(response.status).toBe(400);
    });

    it("should return 400 when unexpected fields are supplied", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, {
        seats: 50,
        totalSeats: 500,
      });

      expect(response.status).toBe(400);
    });
  });

  describe("Successful seat addition", () => {
    it("should allow ADMIN to add seats", async () => {
      const event = await createEvent();

      const response = await addSeatsAsAdmin(event.id, {
        seats: 50,
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("Seats added successfully");
    });

    it("should increase totalSeats by the requested quantity", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      await addSeatsAsAdmin(event.id, { seats: 50 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.totalSeats).toBe(150);
    });

    it("should increase availableSeats by the requested quantity", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      await addSeatsAsAdmin(event.id, { seats: 50 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(110);
    });

    it("should preserve the number of already booked seats", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      await addSeatsAsAdmin(event.id, { seats: 50 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      const bookedBefore = 100 - 60;
      const bookedAfter =
        updatedEvent!.totalSeats - updatedEvent!.availableSeats;

      expect(bookedAfter).toBe(bookedBefore);
    });

    it("should support adding seats when all original seats are booked", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 0,
      });

      const response = await addSeatsAsAdmin(event.id, {
        seats: 50,
      });

      expect(response.status).toBe(200);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.totalSeats).toBe(150);
      expect(updatedEvent?.availableSeats).toBe(50);
    });

    it("should not change ticket price when seats are added", async () => {
      const event = await createEvent({
        ticketPrice: 500,
      });

      await addSeatsAsAdmin(event.id, { seats: 50 });

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(Number(updatedEvent?.ticketPrice)).toBe(500);
    });
  });
});
