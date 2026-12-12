
import request from "supertest";
import prisma from "@/utils/prismaInstance";
import app from "@/app";
import {
  createTestUser,
  createTestAdmin
} from "@/helpers/auth.helper"

describe("GET /api/events", () => {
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
      dateTime: Date;
      totalSeats: number;
      availableSeats: number;
    }> = {}
  ) => {
    const totalSeats = overrides.totalSeats ?? 100;

    return prisma.event.create({
      data: {
        eventCode: overrides.eventCode ?? `EVENT-${Date.now()}-${Math.random()}`,
        name: overrides.name ?? "Tech Conference",
        venue: "Ahmedabad Convention Centre",
        category: "CONFERENCE",
        dateTime:
          overrides.dateTime ??
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats,
        availableSeats: overrides.availableSeats ?? totalSeats,
      },
    });
  };

  describe("Authentication", () => {
    it("should allow a public visitor to list upcoming events", async () => {
      await createEvent();

      const response = await request(app).get("/api/events");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it("should return 401 when token is invalid", async () => {
      const response = await request(app)
        .get("/api/events")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });

    it("should allow an authenticated USER to list events", async () => {
      await createEvent();

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
    });

    it("should allow an authenticated ADMIN to list events", async () => {
      await createEvent();

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });
  });

  describe("Event listing", () => {
    it("should return all upcoming events", async () => {
      await createEvent({ name: "Event A" });
      await createEvent({ name: "Event B" });

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(2);
    });

    it("should exclude past events", async () => {
      await createEvent({
        name: "Past Event",
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      await createEvent({ name: "Upcoming Event" });

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe("Upcoming Event");
    });

    it("should return events ordered by dateTime ascending", async () => {
      await createEvent({
        name: "Later Event",
        dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      });

      await createEvent({
        name: "Earlier Event",
        dateTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);

      const events = response.body.data.events;

      expect(events[0].name).toBe("Earlier Event");
      expect(events[1].name).toBe("Later Event");
    });

    it("should return an empty array when no upcoming events exist", async () => {
      await createEvent({
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe("Pagination", () => {
    it("should use page 1 and limit 10 by default", async () => {
      for (let i = 1; i <= 12; i++) {
        await createEvent({
          eventCode: `DEFAULT-${i}`,
          name: `Event ${i}`,
          dateTime: new Date(Date.now() + i * 60_000),
        });
      }

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(10);
    });

    it("should return the requested page", async () => {
      for (let i = 1; i <= 12; i++) {
        await createEvent({
          eventCode: `PAGE-${i}`,
          name: `Event ${i}`,
          dateTime: new Date(Date.now() + i * 60_000),
        });
      }

      const response = await request(app)
        .get("/api/events?page=2&limit=5")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(5);
    });

    it("should reject an invalid page number", async () => {
      const response = await request(app)
        .get("/api/events?page=0")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(400);
    });

    it("should reject an invalid limit", async () => {
      const response = await request(app)
        .get("/api/events?limit=0")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.status).toBe(400);
    });
  });
});
