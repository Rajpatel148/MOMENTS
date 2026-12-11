
import request from "supertest";
import app from "../../../src/app";
import prisma from "../../../src/utils/prismaInstance";

describe("POST /api/auth/register", () => {
  const testEmail = "registeruser@test.com";

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  it("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Raj Patel",
        email: testEmail,
        password: "SecurePass123",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India"
      });

    expect(response.status).toBe(201);

    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      name: "Raj Patel",
      email: testEmail,
      role: "USER",
      city: "Ahmedabad",
      state: "Gujarat",
      country: "India"
    });

    expect(response.body.data.password).toBeUndefined();
  });

  it("should reject registration when the email is missing", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Raj Patel",
        password: "SecurePass123",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India"
      });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      data: null
    });
  });


  
});
