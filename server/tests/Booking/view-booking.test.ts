
import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("GET /api/bookings/me", () => {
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

  const createEvent = async () => {
    return prisma.event.create({
      data: {
        eventCode: `MYBOOKING-${Date.now()}-${Math.random()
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

  const createBooking = async (
    bookingUserId: string,
    overrides: {
      tickets?: number;
      status?: "CONFIRMED" | "CANCELLED";
      bookedAt?: Date;
    } = {}
  ) => {
    const event = await createEvent();

    return prisma.booking.create({
      data: {
        userId: bookingUserId,
        eventId: event.id,
        tickets: overrides.tickets ?? 2,
        unitPrice: 500,
        totalPrice: 500 * (overrides.tickets ?? 2),
        status: overrides.status ?? "CONFIRMED",
        ...(overrides.bookedAt
          ? { bookedAt: overrides.bookedAt }
          : {}),
      },
    });
  };

  const getMyBookings = (token: string, query = "") =>
    request(app)
      .get(`/api/bookings/me${query}`)
      .set("Authorization", `Bearer ${token}`);

  describe("Authentication", () => {
    it("should return 401 when token is missing", async () => {
      const response = await request(app).get("/api/bookings/me");

      expect(response.status).toBe(401);
    });

    it("should return 401 when token is invalid", async () => {
      const response = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });
  });

  describe("Retrieve user's bookings", () => {
    it("should return 200 when the user has bookings", async () => {
      await createBooking(userId);

      const response = await getMyBookings(userToken);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe(
        "Bookings retrieved successfully"
      );
      expect(response.body.data.bookings).toHaveLength(1);
    });

    it("should return an empty array when the user has no bookings", async () => {
      const response = await getMyBookings(userToken);

      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toEqual([]);
      expect(response.body.data.pagination.total).toBe(0);
    });

    it("should return only bookings belonging to the logged-in user", async () => {
      await createBooking(userId);
      await createBooking(anotherUserId);

      const response = await getMyBookings(userToken);

      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(1);

      for (const booking of response.body.data.bookings) {
        expect(booking.userId).toBe(userId);
      }
    });

    it("should not allow another user to retrieve someone else's bookings using userId query", async () => {
      await createBooking(anotherUserId);

      const response = await getMyBookings(
        userToken,
        `?userId=${anotherUserId}`
      );

      // Unknown query parameters are rejected by the strict schema.
      expect(response.status).toBe(400);
    });

    it("should include event details with every booking", async () => {
      await createBooking(userId);

      const response = await getMyBookings(userToken);

      const booking = response.body.data.bookings[0];

      expect(booking.event).toBeDefined();
      expect(booking.event.id).toBeDefined();
      expect(booking.event.name).toBe("Developer Conference");
      expect(booking.event.venue).toBe(
        "Ahmedabad Convention Centre"
      );
    });

    it("should include ticket count and price information", async () => {
      await createBooking(userId, { tickets: 3 });

      const response = await getMyBookings(userToken);

      const booking = response.body.data.bookings[0];

      expect(booking.tickets).toBe(3);
      expect(Number(booking.unitPrice)).toBe(500);
      expect(Number(booking.totalPrice)).toBe(1500);
    });

    it("should include booking date and status", async () => {
      await createBooking(userId, {
        status: "CONFIRMED",
      });

      const response = await getMyBookings(userToken);

      const booking = response.body.data.bookings[0];

      expect(booking.bookedAt).toBeDefined();
      expect(booking.status).toBe("CONFIRMED");
    });

    it("should include cancelled bookings in booking history", async () => {
      await createBooking(userId, {
        status: "CANCELLED",
      });

      const response = await getMyBookings(userToken);

      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(1);
      expect(response.body.data.bookings[0].status).toBe(
        "CANCELLED"
      );
    });
  });

  describe("Booking sorting", () => {
    it("should return bookings ordered by newest first", async () => {
      await createBooking(userId, {
        bookedAt: new Date("2026-01-01T10:00:00.000Z"),
      });

      await createBooking(userId, {
        bookedAt: new Date("2026-02-01T10:00:00.000Z"),
      });

      const response = await getMyBookings(userToken);

      const bookings = response.body.data.bookings;

      expect(bookings).toHaveLength(2);

      expect(
        new Date(bookings[0].bookedAt).getTime()
      ).toBeGreaterThan(
        new Date(bookings[1].bookedAt).getTime()
      );
    });
  });

  describe("Pagination", () => {
    it("should use page 1 and limit 10 by default", async () => {
      await createBooking(userId);

      const response = await getMyBookings(userToken);

      expect(response.status).toBe(200);
      expect(response.body.data.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
    });

    it("should return the requested page and limit", async () => {
      const event = await createEvent();
      await prisma.booking.createMany({
        data: Array.from({ length: 12 }, (_, i) => ({
          userId,
          eventId: event.id,
          tickets: 2,
          unitPrice: 500,
          totalPrice: 1000,
          bookedAt: new Date(Date.now() + i * 1000),
        })),
      });

      const response = await getMyBookings(
        userToken,
        "?page=2&limit=5"
      );

      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(5);
      expect(response.body.data.pagination).toEqual({
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3,
      });
    });

    it("should return an empty array when the requested page has no bookings", async () => {
      await createBooking(userId);

      const response = await getMyBookings(
        userToken,
        "?page=5&limit=10"
      );

      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toEqual([]);
      expect(response.body.data.pagination.total).toBe(1);
    });

    it("should return 400 for an invalid page number", async () => {
      const response = await getMyBookings(
        userToken,
        "?page=0"
      );

      expect(response.status).toBe(400);
    });

    it("should return 400 for a negative page number", async () => {
      const response = await getMyBookings(
        userToken,
        "?page=-1"
      );

      expect(response.status).toBe(400);
    });

    it("should return 400 for a decimal page number", async () => {
      const response = await getMyBookings(
        userToken,
        "?page=1.5"
      );

      expect(response.status).toBe(400);
    });

    it("should return 400 when limit is zero", async () => {
      const response = await getMyBookings(
        userToken,
        "?limit=0"
      );

      expect(response.status).toBe(400);
    });

    it("should return 400 when limit exceeds 100", async () => {
      const response = await getMyBookings(
        userToken,
        "?limit=101"
      );

      expect(response.status).toBe(400);
    });
  });
});
