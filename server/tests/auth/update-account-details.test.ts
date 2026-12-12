import request from "supertest";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser, createTestAdmin } from "@/helpers/auth.helper";

describe("PATCH /api/auth/me", () => {
  let user: any;
  let anotherUser: any;
  let userToken: string;
  let anotherUserToken: string;
  

  beforeEach(async () => {
    await prisma.revokedToken.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    user  = await createTestUser();
    anotherUser  = await createTestUser();

    userToken   = user.token;
    anotherUserToken = anotherUser.token;
  });

  afterAll(async () => {
    await prisma.revokedToken.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  const updateAccount = (token: string, body: object) =>
    request(app)
      .patch("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .send(body);

  describe("Authentication", () => {
    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .patch("/api/auth/me")
        .send({ name: "Updated Name" });

      expect(response.status).toBe(401);
    });

    it("should return 401 for invalid token", async () => {
      const response = await updateAccount(
        "invalid-token",
        { name: "Updated Name" }
      );

      expect(response.status).toBe(401);
    });
  });

  describe("Successful account updates", () => {
    it("should update the user's name", async () => {
      const response = await updateAccount(userToken, {
        name: "Updated Name",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.name).toBe("Updated Name");
    });

    it("should update the user's email", async () => {
      const response = await updateAccount(userToken, {
        email: "updated@example.com",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(
        "updated@example.com"
      );
    });

    it("should update location details", async () => {
      const response = await updateAccount(userToken, {
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.city).toBe("Ahmedabad");
      expect(response.body.data.user.state).toBe("Gujarat");
      expect(response.body.data.user.country).toBe("India");
    });

    it("should clear nullable location details", async () => {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          city: "Ahmedabad",
          state: "Gujarat",
          country: "India",
        },
      });

      const response = await updateAccount(userToken, {
        city: null,
        state: null,
        country: null,
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.city).toBeNull();
      expect(response.body.data.user.state).toBeNull();
      expect(response.body.data.user.country).toBeNull();
    });

    it("should update multiple fields together", async () => {
      const response = await updateAccount(userToken, {
        name: "Updated Name",
        city: "Ahmedabad",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.name).toBe("Updated Name");
      expect(response.body.data.user.city).toBe("Ahmedabad");
    });

    it("should preserve fields that were not updated", async () => {
      const originalEmail = user.email;

      await updateAccount(userToken, {
        name: "New Name",
      });

      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.name).toBe("New Name");
      expect(updatedUser?.email).toBe(originalEmail);
    });
  });

  describe("Validation", () => {
    it("should reject an invalid email", async () => {
      const response = await updateAccount(userToken, {
        email: "invalid-email",
      });

      expect(response.status).toBe(400);
    });

    it("should reject an empty name", async () => {
      const response = await updateAccount(userToken, {
        name: "",
      });

      expect(response.status).toBe(400);
    });

    it("should reject a location value shorter than the supported minimum", async () => {
      const response = await updateAccount(userToken, {
        city: "A",
      });

      expect(response.status).toBe(400);
    });

    it("should reject an empty request body", async () => {
      const response = await updateAccount(userToken, {});

      expect(response.status).toBe(400);
    });

    it("should reject unexpected fields", async () => {
      const response = await updateAccount(userToken, {
        name: "Updated Name",
        role: "ADMIN",
      });

      expect(response.status).toBe(400);
    });

    it("should not allow password updates through this endpoint", async () => {
      const response = await updateAccount(userToken, {
        password: "NewPassword123",
      });

      expect(response.status).toBe(400);
    });
  });

  describe("Email uniqueness", () => {
    it("should reject an email already used by another user", async () => {
      const response = await updateAccount(userToken, {
        email: anotherUser.email,
      });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe(
        "Email is already registered"
      );
    });

    it("should allow the user to keep their existing email", async () => {
      const response = await updateAccount(userToken, {
        email: user.email,
      });

      expect(response.status).toBe(200);
    });
  });

  describe("Account security", () => {
    it("should not expose the password hash", async () => {
      const response = await updateAccount(userToken, {
        name: "Updated Name",
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it("should not allow updating another user's account", async () => {
      const response = await request(app)
        .patch("/api/auth/me")
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          userId: anotherUser.id,
          name: "Hacked Name",
        });

      expect(response.status).toBe(400);

      const unchangedUser = await prisma.user.findUnique({
        where: { id: anotherUser.id },
      });

      expect(unchangedUser?.name).toBe(anotherUser.name);
    });
  });
});
