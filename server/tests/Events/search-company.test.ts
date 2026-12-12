
import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import {
  createTestUser,
  createTestAdmin
} from "@/helpers/auth.helper"

describe("GET /api/events/search", () => {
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
        availableSeats: totalSeats,
      },
    });
  };

  const searchAsUser = (query = "") =>
    request(app)
      .get(`/api/events/search${query}`)
      .set("Authorization", `Bearer ${userToken}`);

  const searchAsAdmin = (query = "") =>
    request(app)
      .get(`/api/events/search${query}`)
      .set("Authorization", `Bearer ${adminToken}`);

  describe("Authentication", () => {
    it("should allow a public visitor to search upcoming events", async () => {
      await createEvent({ name: "Public Music Night" });

      const response = await request(app).get(
        "/api/events/search?name=public",
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it("should return 401 when token is invalid", async () => {
      const response = await request(app)
        .get("/api/events/search")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });
  });

  describe("Search by individual filters", () => {
    it("should search events by name (partial, case-insensitive)", async () => {
      await createEvent({ name: "JavaScript Developer Conference" });
      await createEvent({ name: "Music Festival" });

      const response = await searchAsUser("?name=javascript");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe(
        "JavaScript Developer Conference"
      );
    });

    it("should search events by venue", async () => {
      await createEvent({ venue: "Riverfront Convention Centre" });
      await createEvent({ venue: "University Auditorium" });

      const response = await searchAsUser("?venue=riverfront");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].venue).toBe(
        "Riverfront Convention Centre"
      );
    });

    it("should search events by category", async () => {
      await createEvent({ category: "CONFERENCE" });
      await createEvent({ category: "MUSIC" });

      const response = await searchAsUser("?category=CONFERENCE");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].category).toBe("CONFERENCE");
    });

    it("should search events by date range", async () => {
      await createEvent({
        name: "Inside Date Range",
        dateTime: new Date("2027-05-15T10:00:00.000Z"),
      });

      await createEvent({
        name: "Outside Date Range",
        dateTime: new Date("2027-06-15T10:00:00.000Z"),
      });

      const response = await searchAsUser(
        "?dateFrom=2027-05-01T00:00:00.000Z&dateTo=2027-05-31T23:59:59.999Z"
      );

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe("Inside Date Range");
    });

    it("should search events by minimum ticket price", async () => {
      await createEvent({ name: "Affordable Event", ticketPrice: 200 });
      await createEvent({ name: "Premium Event", ticketPrice: 1000 });

      const response = await searchAsUser("?minPrice=500");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe("Premium Event");
    });

    it("should search events by maximum ticket price", async () => {
      await createEvent({ name: "Affordable Event", ticketPrice: 200 });
      await createEvent({ name: "Premium Event", ticketPrice: 1000 });

      const response = await searchAsUser("?maxPrice=500");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe("Affordable Event");
    });

    it("should search events within a price range", async () => {
      await createEvent({ name: "Cheap Event", ticketPrice: 100 });
      await createEvent({ name: "Mid-range Event", ticketPrice: 500 });
      await createEvent({ name: "Expensive Event", ticketPrice: 1500 });

      const response = await searchAsUser("?minPrice=300&maxPrice=800");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe("Mid-range Event");
    });
  });

  describe("Combined filters", () => {
    it("should apply multiple filters together using AND logic", async () => {
      await createEvent({
        name: "JavaScript Conference",
        venue: "Riverfront Hall",
        category: "CONFERENCE",
        ticketPrice: 500,
      });

      await createEvent({
        name: "JavaScript Music Show",
        venue: "Riverfront Hall",
        category: "MUSIC",
        ticketPrice: 500,
      });

      const response = await searchAsUser(
        "?name=javascript&venue=riverfront&category=CONFERENCE&minPrice=300&maxPrice=700"
      );

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].category).toBe("CONFERENCE");
    });

    it("should return an empty array when no events match", async () => {
      await createEvent({ name: "Music Festival" });

      const response = await searchAsUser("?name=nonexistent");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe("Role-based search", () => {
    it("should exclude past events from USER search results", async () => {
      await createEvent({
        name: "Past Conference",
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      await createEvent({ name: "Upcoming Conference" });

      const response = await searchAsUser("?name=conference");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].name).toBe(
        "Upcoming Conference"
      );
    });

    it("should include past events in ADMIN search results", async () => {
      await createEvent({
        name: "Past Conference",
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      await createEvent({ name: "Upcoming Conference" });

      const response = await searchAsAdmin("?name=conference");

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(2);
    });
  });

  describe("Sorting and pagination", () => {
    it("should return search results ordered by date ascending", async () => {
      await createEvent({
        name: "Later Conference",
        dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      });

      await createEvent({
        name: "Earlier Conference",
        dateTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      });

      const response = await searchAsUser("?name=conference");

      expect(response.status).toBe(200);
      expect(response.body.data.events[0].name).toBe(
        "Earlier Conference"
      );
      expect(response.body.data.events[1].name).toBe(
        "Later Conference"
      );
    });

    it("should support pagination", async () => {
      for (let i = 1; i <= 12; i++) {
        await createEvent({
          eventCode: `SEARCH-${i}`,
          name: `Conference ${i}`,
          dateTime: new Date(Date.now() + i * 60_000),
        });
      }

      const response = await searchAsUser(
        "?name=conference&page=2&limit=5"
      );

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(5);
      expect(response.body.data.pagination).toMatchObject({
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3,
      });
    });
  });

  describe("Query validation", () => {
    it("should reject an invalid date", async () => {
      const response = await searchAsUser("?dateFrom=not-a-date");

      expect(response.status).toBe(400);
    });

    it("should reject a negative minimum price", async () => {
      const response = await searchAsUser("?minPrice=-100");

      expect(response.status).toBe(400);
    });

    it("should reject minPrice greater than maxPrice", async () => {
      const response = await searchAsUser(
        "?minPrice=1000&maxPrice=500"
      );

      expect(response.status).toBe(400);
    });

    it("should reject dateFrom later than dateTo", async () => {
      const response = await searchAsUser(
        "?dateFrom=2027-06-01&dateTo=2027-05-01"
      );

      expect(response.status).toBe(400);
    });

    it("should reject invalid pagination values", async () => {
      const response = await searchAsUser("?page=0&limit=0");

      expect(response.status).toBe(400);
    });
  });
});
