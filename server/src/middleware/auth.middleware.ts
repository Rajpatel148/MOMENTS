import { Request, RequestHandler } from "express";
import { UserRole } from "@prisma/client";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import prisma from "../utils/prismaInstance";
import { createResponse } from "../utils/apiResponse";

const JWT_SECRET = process.env.JWT_SECRET || "raj";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  city: string | null;
  state: string | null;
  country: string | null;
}

type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

export const requireAuth: RequestHandler = async (req, res, next) => {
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
    const tokenHash = createHash("sha256").update(match[1]).digest("hex");
    const revokedToken = await prisma.revokedToken.findUnique({
      where: { tokenHash },
      select: { tokenHash: true },
    });

    if (revokedToken) {
      res.status(401).json(createResponse(false, "Invalid authentication token", null));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        city: true,
        state: true,
        country: true,
      },
    });

    if (!user) {
      res.status(401).json(createResponse(false, "Invalid authentication token", null));
      return;
    }

    (req as AuthenticatedRequest).user = user;
    next();
  } catch (error) {
    console.error("Authentication Error:", error);
    res.status(500).json(
      createResponse(false, "Something went wrong while authenticating", null),
    );
  }
};

export const optionalAuth: RequestHandler = (req, res, next) => {
  if (!req.header("authorization")) {
    next();
    return;
  }

  return requireAuth(req, res, next);
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    res.status(401).json(createResponse(false, "Authentication required", null));
    return;
  }

  if (user.role !== "ADMIN") {
    res.status(403).json(createResponse(false, "Admin access required", null));
    return;
  }

  next();
};

export const requireUser: RequestHandler = (req, res, next) => {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    res.status(401).json(createResponse(false, "Authentication required", null));
    return;
  }

  if (user.role !== "USER") {
    res.status(403).json(createResponse(false, "User access required", null));
    return;
  }

  next();
};
