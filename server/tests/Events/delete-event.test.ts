import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("DELETE /api/events/:id", () => {
  let userToken: string;
  let adminToken: string;
  let testUserId: string;

  beforeAll(async () => {
    const user = await createTestUser();
    const admin = await createTestAdmin();
    userToken = user.token;
    adminToken = admin.token;
    testUserId = user.user.id;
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

  const createEvent = async () => {
    return prisma.event.create({
      data: {
        eventCode: `DELETE-${Date.now()}-${Math.random()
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
      },
    });
  };

  const deleteAsAdmin = (eventId: string) =>
    request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

  const deleteAsUser = (eventId: string) =>
    request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);

  describe("Authentication and authorization", () => {
    it("should return 401 when token is missing", async () => {
      const event = await createEvent();

      const response = await request(app).delete(`/api/events/${event.id}`);

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const event = await createEvent();

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });

    it("should return 403 when USER tries to delete an event", async () => {
      const event = await createEvent();

      const response = await deleteAsUser(event.id);

      expect(response.status).toBe(403);

      // Confirm that the event was not deleted.
      const existingEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(existingEvent).not.toBeNull();
    });
  });

  describe("Event ID validation", () => {
    it("should return 400 for an invalid event UUID", async () => {
      const response = await deleteAsAdmin("invalid-event-id");

      expect(response.status).toBe(400);
    });

    it("should return 404 when the event does not exist", async () => {
      const response = await deleteAsAdmin(
        "550e8400-e29b-41d4-a716-446655440000",
      );

      expect(response.status).toBe(404);
    });
  });

  describe("Successful deletion", () => {
    it("should allow ADMIN to delete an event", async () => {
      const event = await createEvent();

      const response = await deleteAsAdmin(event.id);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("Event deleted successfully");
    });

    it("should permanently remove the event from the database", async () => {
      const event = await createEvent();

      const response = await deleteAsAdmin(event.id);

      expect(response.status).toBe(200);

      const deletedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(deletedEvent).toBeNull();
    });
  });

  describe("Booking restrictions", () => {
    it("should return 409 when the event has existing bookings", async () => {
      const event = await createEvent();

      await prisma.booking.create({
        data: {
          userId: testUserId,
          eventId: event.id,
          tickets: 2,
          unitPrice: 500,
          totalPrice: 1000,
          status: "CONFIRMED",
        },
      });

      const response = await deleteAsAdmin(event.id);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);

      // Event must remain in the database.
      const existingEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(existingEvent).not.toBeNull();
    });
  });
});
