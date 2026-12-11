
import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import {
  createTestAdmin,
  createTestUser,
} from "../../src/helpers/auth.helper";

describe("POST /api/events", () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();

    const admin = await createTestAdmin();
    const user = await createTestUser();

    adminToken = admin.token;
    userToken = user.token;
  });

  it("should create an event successfully for ADMIN", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "TECH2027",
        name: "Developer Conference",
        venue: "Convention Center",
        category: "CONFERENCE",
        dateTime: "2027-05-20T10:00:00.000Z",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 200,
      });

    expect(response.status).toBe(201);

    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      eventCode: "TECH2027",
      name: "Developer Conference",
      city: "Ahmedabad",
      state: "Gujarat",
      country: "India",
      totalSeats: 200,
      availableSeats: 200,
    });

    expect(response.body.data.id).toBeDefined();
  });

  it("should reject event creation by USER", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        eventCode: "TECH2027",
        name: "Developer Conference",
        venue: "Convention Center",
        category: "CONFERENCE",
        dateTime: "2027-05-20T10:00:00.000Z",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 200,
      });

    expect(response.status).toBe(403);
  });

  it("should reject event creation without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send({
        eventCode: "TECH2027",
        name: "Developer Conference",
        venue: "Convention Center",
        category: "CONFERENCE",
        dateTime: "2027-05-20T10:00:00.000Z",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        ticketPrice: 500,
        totalSeats: 200,
      });

    expect(response.status).toBe(401);
  });

  it("should reject an event with a duplicate event code", async () => {
    const event = {
      eventCode: "TECH2027",
      name: "Developer Conference",
      venue: "Convention Center",
      category: "CONFERENCE",
      dateTime: "2027-05-20T10:00:00.000Z",
      city: "Ahmedabad",
      state: "Gujarat",
      country: "India",
      ticketPrice: 500,
      totalSeats: 200,
    };

    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);
    const duplicateResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    expect(firstResponse.status).toBe(201);
    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.success).toBe(false);
  });

});
