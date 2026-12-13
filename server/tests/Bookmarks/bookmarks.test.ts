import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser } from "@/helpers/auth.helper";

describe("Event bookmarks API", () => {
  let userId: string;
  let otherUserId: string;
  let userToken: string;
  let otherUserToken: string;

  beforeAll(async () => {
    const user = await createTestUser();
    const otherUser = await createTestUser();

    userId = user.user.id;
    otherUserId = otherUser.user.id;
    userToken = user.token;
    otherUserToken = otherUser.token;
  });

  beforeEach(async () => {
    await prisma.eventBookmark.deleteMany();
    await prisma.event.deleteMany();
  });

  afterAll(async () => {
    await prisma.eventBookmark.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherUserId] } } });
    await prisma.$disconnect();
  });

  const createEvent = async () =>
    prisma.event.create({
      data: {
        eventCode: `BOOKMARK-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: "Saved Event",
        venue: "City Arena",
        category: "MUSIC",
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 100,
        availableSeats: 100,
      },
    });

  const withToken = (token: string) => ({
    Authorization: `Bearer ${token}`,
  });

  describe("Authentication", () => {
    it.each([
      ["POST", (eventId: string) => request(app).post(`/api/bookmarks/${eventId}`)],
      ["DELETE", (eventId: string) => request(app).delete(`/api/bookmarks/${eventId}`)],
      ["GET list", () => request(app).get("/api/bookmarks/me")],
      ["GET status", (eventId: string) => request(app).get(`/api/bookmarks/${eventId}/status`)],
    ])("%s requires authentication", async (_method, makeRequest) => {
      const event = await createEvent();
      const response = await makeRequest(event.id);

      expect(response.status).toBe(401);
    });
  });

  describe("POST /api/bookmarks/:eventId", () => {
    it("rejects an invalid event ID", async () => {
      const response = await request(app)
        .post("/api/bookmarks/not-a-uuid")
        .set(withToken(userToken));

      expect(response.status).toBe(400);
    });

    it("creates a bookmark for the authenticated user", async () => {
      const event = await createEvent();

      const response = await request(app)
        .post(`/api/bookmarks/${event.id}`)
        .set(withToken(userToken));

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.bookmark.eventId).toBe(event.id);
      expect(response.body.data.bookmark.userId).toBe(userId);
    });

    it("rejects a duplicate bookmark", async () => {
      const event = await createEvent();

      await request(app)
        .post(`/api/bookmarks/${event.id}`)
        .set(withToken(userToken));
      const response = await request(app)
        .post(`/api/bookmarks/${event.id}`)
        .set(withToken(userToken));

      expect(response.status).toBe(409);
    });

    it("returns not found for a missing event", async () => {
      const response = await request(app)
        .post("/api/bookmarks/00000000-0000-4000-8000-000000000000")
        .set(withToken(userToken));

      expect(response.status).toBe(404);
    });
  });

  describe("DELETE /api/bookmarks/:eventId", () => {
    it("rejects an invalid event ID", async () => {
      const response = await request(app)
        .delete("/api/bookmarks/not-a-uuid")
        .set(withToken(userToken));

      expect(response.status).toBe(400);
    });

    it("returns not found when the user has not bookmarked the event", async () => {
      const event = await createEvent();

      const response = await request(app)
        .delete(`/api/bookmarks/${event.id}`)
        .set(withToken(userToken));

      expect(response.status).toBe(404);
    });

    it("removes the current user's bookmark", async () => {
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId, eventId: event.id },
      });

      const response = await request(app)
        .delete(`/api/bookmarks/${event.id}`)
        .set(withToken(userToken));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(
        await prisma.eventBookmark.count({ where: { userId, eventId: event.id } }),
      ).toBe(0);
    });

    it("does not remove another user's bookmark", async () => {
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId, eventId: event.id },
      });

      const response = await request(app)
        .delete(`/api/bookmarks/${event.id}`)
        .set(withToken(otherUserToken));

      expect(response.status).toBe(404);
      expect(
        await prisma.eventBookmark.count({ where: { userId, eventId: event.id } }),
      ).toBe(1);
    });
  });

  describe("GET /api/bookmarks/me", () => {
    it("returns only the current user's bookmarks with event details", async () => {
      const ownEvent = await createEvent();
      const otherEvent = await createEvent();
      await prisma.eventBookmark.createMany({
        data: [
          { userId, eventId: ownEvent.id },
          { userId: otherUserId, eventId: otherEvent.id },
        ],
      });

      const response = await request(app)
        .get("/api/bookmarks/me")
        .set(withToken(userToken));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.bookmarks).toHaveLength(1);
      expect(response.body.data.bookmarks[0].event.id).toBe(ownEvent.id);
      expect(response.body.data.bookmarks[0].userId).toBe(userId);
    });

    it("returns an empty list when the user has no bookmarks", async () => {
      const response = await request(app)
        .get("/api/bookmarks/me")
        .set(withToken(userToken));

      expect(response.status).toBe(200);
      expect(response.body.data.bookmarks).toEqual([]);
    });

    it("paginates bookmarks using the existing page and limit convention", async () => {
      const events = await Promise.all(
        Array.from({ length: 12 }, () => createEvent()),
      );
      await prisma.eventBookmark.createMany({
        data: events.map((event) => ({ userId, eventId: event.id })),
      });

      const response = await request(app)
        .get("/api/bookmarks/me?page=2&limit=5")
        .set(withToken(userToken));

      expect(response.status).toBe(200);
      expect(response.body.data.bookmarks).toHaveLength(5);
      expect(response.body.data.pagination).toEqual({
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3,
      });
    });

    it("returns the event fields used by event cards", async () => {
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId, eventId: event.id },
      });

      const response = await request(app)
        .get("/api/bookmarks/me")
        .set(withToken(userToken));
      const returnedEvent = response.body.data.bookmarks[0].event;

      expect(returnedEvent).toEqual(
        expect.objectContaining({
          id: event.id,
          eventCode: event.eventCode,
          name: event.name,
          category: event.category,
          venue: event.venue,
          city: event.city,
          state: event.state,
          country: event.country,
          dateTime: event.dateTime.toISOString(),
          availableSeats: event.availableSeats,
        }),
      );
      expect(Number(returnedEvent.ticketPrice)).toBe(500);
    });

    it("removes bookmarks when their event is deleted", async () => {
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId, eventId: event.id },
      });

      await prisma.event.delete({ where: { id: event.id } });

      expect(
        await prisma.eventBookmark.count({
          where: { userId, eventId: event.id },
        }),
      ).toBe(0);
    });

    it("removes bookmarks when their user is deleted", async () => {
      const temporaryUser = await createTestUser();
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId: temporaryUser.user.id, eventId: event.id },
      });

      await prisma.user.delete({ where: { id: temporaryUser.user.id } });

      expect(
        await prisma.eventBookmark.count({
          where: { userId: temporaryUser.user.id, eventId: event.id },
        }),
      ).toBe(0);
    });
  });

  describe("GET /api/bookmarks/:eventId/status", () => {
    it("rejects an invalid event ID", async () => {
      const response = await request(app)
        .get("/api/bookmarks/not-a-uuid/status")
        .set(withToken(userToken));

      expect(response.status).toBe(400);
    });

    it("reports whether the current user bookmarked the event", async () => {
      const event = await createEvent();
      await prisma.eventBookmark.create({
        data: { userId, eventId: event.id },
      });

      const response = await request(app)
        .get(`/api/bookmarks/${event.id}/status`)
        .set(withToken(userToken));

      expect(response.status).toBe(200);
      expect(response.body.data.isBookmarked).toBe(true);
    });

    it("reports false when the event is not bookmarked by the current user", async () => {
      const event = await createEvent();

      const response = await request(app)
        .get(`/api/bookmarks/${event.id}/status`)
        .set(withToken(otherUserToken));

      expect(response.status).toBe(200);
      expect(response.body.data.isBookmarked).toBe(false);
    });

    it("returns not found for a missing event", async () => {
      const response = await request(app)
        .get("/api/bookmarks/00000000-0000-4000-8000-000000000000/status")
        .set(withToken(userToken));

      expect(response.status).toBe(404);
    });
  });
});
