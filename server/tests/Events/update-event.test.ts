import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("PUT /api/events/:id", () => {
  let userToken: string;
  let adminToken: string;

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

  const createEvent = async (
    overrides: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: Date;
      ticketPrice: number;
      totalSeats: number;
      availableSeats: number;
    }> = {}
  ) => {
    const totalSeats = overrides.totalSeats ?? 100;

    return prisma.event.create({
      data: {
        eventCode:
          overrides.eventCode ??
          `EVENT-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: overrides.name ?? "Developer Conference",
        venue: overrides.venue ?? "Ahmedabad Convention Centre",
        category: overrides.category ?? "CONFERENCE",
        dateTime:
          overrides.dateTime ??
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: overrides.ticketPrice ?? 500,
        totalSeats,
        availableSeats: overrides.availableSeats ?? totalSeats,
      },
    });
  };

  const updateAsAdmin = (eventId: string, body: object) =>
    request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(body);

  const updateAsUser = (eventId: string, body: object) =>
    request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(body);

  describe("Authentication and authorization", () => {
    it("should return 401 when token is missing", async () => {
      const event = await createEvent();

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .send({ name: "Updated Event" });

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const event = await createEvent();

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set("Authorization", "Bearer invalid-token")
        .send({ name: "Updated Event" });

      expect(response.status).toBe(401);
    });

    it("should return 403 when a USER tries to update an event", async () => {
      const event = await createEvent();

      const response = await updateAsUser(event.id, {
        name: "Updated Event",
      });

      expect(response.status).toBe(403);
    });
  });

  describe("Successful updates", () => {
    it("should allow ADMIN to update an event name", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        name: "Updated Developer Conference",
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(
        "Updated Developer Conference"
      );
    });

    it("should update multiple event fields", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        name: "Full Stack Conference",
        venue: "New Convention Centre",
        category: "TECHNOLOGY",
        city: "Surat",
        state: "Gujarat",
        country: "India",
        ticketPrice: 750,
      });

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        name: "Full Stack Conference",
        venue: "New Convention Centre",
        category: "TECHNOLOGY",
        city: "Surat",
        state: "Gujarat",
        country: "India",
      });

      expect(Number(response.body.data.ticketPrice)).toBe(750);
    });

    it("should update only the fields provided", async () => {
      const event = await createEvent({
        name: "Original Event",
        venue: "Original Venue",
      });

      const response = await updateAsAdmin(event.id, {
        name: "Updated Event",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe("Updated Event");
      expect(response.body.data.venue).toBe("Original Venue");
    });

    it("should update event dateTime", async () => {
      const event = await createEvent();

      const newDate = "2027-08-20T10:00:00.000Z";

      const response = await updateAsAdmin(event.id, {
        dateTime: newDate,
      });

      expect(response.status).toBe(200);
      expect(new Date(response.body.data.dateTime).toISOString()).toBe(
        newDate
      );
    });

    it("should preserve already-booked seats when increasing capacity", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      const response = await updateAsAdmin(event.id, {
        totalSeats: 120,
      });

      expect(response.status).toBe(200);
      expect(response.body.data.totalSeats).toBe(120);
      expect(response.body.data.availableSeats).toBe(80);
    });

    it("should preserve available seats when total capacity is unchanged", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      const response = await updateAsAdmin(event.id, {
        name: "Updated Event",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.availableSeats).toBe(60);
    });
  });

  describe("Event ID validation", () => {
    it("should return 400 for an invalid event UUID", async () => {
      const response = await updateAsAdmin("invalid-id", {
        name: "Updated Event",
      });

      expect(response.status).toBe(400);
    });

    it("should return 404 when event does not exist", async () => {
      const response = await updateAsAdmin(
        "550e8400-e29b-41d4-a716-446655440000",
        { name: "Updated Event" }
      );

      expect(response.status).toBe(404);
    });
  });

  describe("Input validation", () => {
    it("should reject an empty update body", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {});

      expect(response.status).toBe(400);
    });

    it("should reject an empty event name", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        name: "   ",
      });

      expect(response.status).toBe(400);
    });

    it("should reject a negative ticket price", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        ticketPrice: -100,
      });

      expect(response.status).toBe(400);
    });

    it("should reject zero or negative total seats", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        totalSeats: 0,
      });

      expect(response.status).toBe(400);
    });

    it("should reject a non-integer totalSeats value", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        totalSeats: 10.5,
      });

      expect(response.status).toBe(400);
    });

    it("should reject invalid dateTime", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        dateTime: "not-a-date",
      });

      expect(response.status).toBe(400);
    });

    it("should not allow direct modification of availableSeats", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        availableSeats: 999,
      });

      expect(response.status).toBe(400);
    });

    it("should not allow changing the event database ID", async () => {
      const event = await createEvent();

      const response = await updateAsAdmin(event.id, {
        id: "550e8400-e29b-41d4-a716-446655440000",
      });

      expect(response.status).toBe(400);
    });
  });

  describe("Business rules", () => {
    it("should reject reducing totalSeats below already-booked seats", async () => {
      const event = await createEvent({
        totalSeats: 100,
        availableSeats: 60,
      });

      const response = await updateAsAdmin(event.id, {
        totalSeats: 30,
      });

      expect(response.status).toBe(400);

      const unchangedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(unchangedEvent?.totalSeats).toBe(100);
      expect(unchangedEvent?.availableSeats).toBe(60);
    });

    it("should return 409 when eventCode already belongs to another event", async () => {
      await createEvent({ eventCode: "EXISTING-001" });
      const event = await createEvent({ eventCode: "ORIGINAL-002" });

      const response = await updateAsAdmin(event.id, {
        eventCode: "EXISTING-001",
      });

      expect(response.status).toBe(409);
    });
  });
});
