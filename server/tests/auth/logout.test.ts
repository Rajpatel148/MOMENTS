
import request from "supertest";
import { createHash } from "node:crypto";
import app from "@/app";
import prisma from "@/utils/prismaInstance";
import { createTestUser } from "@/helpers/auth.helper";

describe("POST /api/auth/logout", () => {
  let userId: string;
  let token: string;

  beforeEach(async () => {
    const account = await createTestUser();
    userId = account.user.id;
    token = account.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  afterEach(async () => {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await prisma.revokedToken.deleteMany({ where: { tokenHash } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("should logout successfully", async () => {
    const response = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Logged out successfully");
  });

  it("should reject logout without token", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(401);
  });

  it("should reject an invalid token", async () => {
    const response = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should invalidate the token after logout", async () => {
    await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("should store a revoked token hash instead of the raw token", async () => {
    await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    const records = await prisma.revokedToken.findMany({
      where: { tokenHash: createHash("sha256").update(token).digest("hex") },
    });

    expect(records).toHaveLength(1);
    expect(records[0].tokenHash).not.toBe(token);
  });
});
