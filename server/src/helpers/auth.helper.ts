import { randomUUID } from "node:crypto";
import { UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../utils/prismaInstance";

const JWT_SECRET = process.env.JWT_SECRET || "raj";

const createTestAccount = async (role: UserRole) => {
  const email = `test-${role.toLowerCase()}-${randomUUID()}@example.test`;
  const user = await prisma.user.create({
    data: {
      name: `Test ${role}`,
      email,
      password: await bcrypt.hash("Password123", 12),
      role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  const token = jwt.sign(
    { id: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" },
  );

  return { ...user, token, user };
};

export const createTestAdmin = () => createTestAccount(UserRole.ADMIN);

export const createTestUser = () => createTestAccount(UserRole.USER);
