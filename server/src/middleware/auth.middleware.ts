import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import prisma from "../utils/prismaInstance";
import { createResponse } from "../utils/apiResponse";

const JWT_SECRET = process.env.JWT_SECRET || "raj";

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const authorization = req.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    res.status(401).json(createResponse(false, "Authentication required", null));
    return;
  }

  let userId: string;
  try {
    const payload = jwt.verify(match[1], JWT_SECRET);
    if (typeof payload === "string" || typeof payload.id !== "string") {
      res.status(401).json(createResponse(false, "Invalid authentication token", null));
      return;
    }
    userId = payload.id;
  } catch {
    res.status(401).json(createResponse(false, "Invalid authentication token", null));
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user) {
      res.status(401).json(createResponse(false, "Invalid authentication token", null));
      return;
    }

    if (user.role !== "ADMIN") {
      res.status(403).json(createResponse(false, "Admin access required", null));
      return;
    }

    next();
  } catch (error) {
    console.error("Admin Authentication Error:", error);
    res.status(500).json(
      createResponse(false, "Something went wrong while authenticating", null),
    );
  }
};
