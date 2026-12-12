
import { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { ApiResponse, createResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import prisma from "../../utils/prismaInstance";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import * as authService from "./auth.service";

const JWT_SECRET = process.env.JWT_SECRET || "raj";

// ------------------------------------
// TYPES
// ------------------------------------

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  city?: string;
  state?: string;
  country?: string;
}

interface LoginRequest {
  email?: unknown;
  password?: unknown;
}

// ------------------------------------
// REGISTER CONTROLLER
// ------------------------------------

export const register: RequestHandler<
  unknown,
  ApiResponse,
  RegisterRequest,
  unknown
> = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      city,
      state,
      country,
    } = req.body;

    // 1. Validate required fields
    if (
      !name?.trim() ||
      !email?.trim() ||
      !password
    ) {
      res.status(400).json(
        createResponse(
          false,
          "Name, email and password are required",
          null,
        ),
      );
      return;
    }

    // 2. Normalize input
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      res.status(400).json(
        createResponse(false, "Invalid email address", null),
      );
      return;
    }

    // 4. Validate password
    if (password.length < 8) {
      res.status(400).json(
        createResponse(
          false,
          "Password must be at least 8 characters long",
          null,
        ),
      );
      return;
    }

    // 5. Normalize optional location fields
    const normalizedCity = city?.trim() || null;
    const normalizedState = state?.trim() || null;
    const normalizedCountry = country?.trim() || null;

    // 6. Check existing user
    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      res.status(409).json(
        createResponse(
          false,
          "User with this email already exists",
          null,
        ),
      );
      return;
    }

    // 7. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 8. Create user
    const user = await prisma.user.create({
      data: {
        name: normalizedName,
        email: normalizedEmail,
        password: hashedPassword,

        city: normalizedCity,
        state: normalizedState,
        country: normalizedCountry,

        // role automatically defaults to USER
      },
      select: {
        name: true,
        email: true,
        role: true,
        city: true,
        state: true,
        country: true,
      },
    });

    // 9. Send success response
    res.status(201).json(
      createResponse(
        true,
        "User registered successfully",
        user,
      ),
    );

  } catch (error) {
    console.error("Register Controller Error:", error);

    // 10. Handle Prisma unique constraint error
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json(
        createResponse(
          false,
          "User with this email already exists",
          null,
        ),
      );
      return;
    }

    // 11. Handle unexpected errors
    res.status(500).json(
      createResponse(
        false,
        "Something went wrong while registering user",
        null,
      ),
    );
  }
};

export const login: RequestHandler<
  unknown,
  ApiResponse,
  LoginRequest,
  unknown
> = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      res.status(400).json(
        createResponse(false, "Email and password are required", null),
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      res.status(400).json(createResponse(false, "Invalid email address", null));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        password: true,
        city: true,
        state: true,
        country: true,
      },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      res
        .status(401)
        .json(createResponse(false, "Invalid email or password", null));
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      state: user.state,
      country: user.country,
    };

    res.status(200).json(
      createResponse(true, "User logged in successfully", {
        user: safeUser,
        token,
      }),
    );
  } catch (error) {
    console.error("Login Controller Error:", error);
    res.status(500).json(
      createResponse(false, "Something went wrong while logging in", null),
    );
  }
};

export const logout: RequestHandler = async (req, res) => {
  const authorization = req.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    res.status(401).json(createResponse(false, "Authentication required", null));
    return;
  }

  try {
    const payload = jwt.decode(match[1]);
    const expiresAt =
      !payload || typeof payload === "string" || typeof payload.exp !== "number"
        ? null
        : new Date(payload.exp * 1000);
    const tokenHash = createHash("sha256").update(match[1]).digest("hex");

    await prisma.revokedToken.upsert({
      where: { tokenHash },
      create: {
        tokenHash,
        expiresAt,
      },
      update: {},
    });

    res.status(200).json(
      createResponse(true, "Logged out successfully", null),
    );
  } catch (error) {
    console.error("Logout Controller Error:", error);
    res.status(500).json(
      createResponse(false, "Something went wrong while logging out", null),
    );
  }
};




export const updateAccount: RequestHandler<
  unknown,
  ApiResponse,
  unknown
> = async (req, res) => {
  const userId = (req as typeof req & { user: { id: string } }).user.id;

  try {
    const updatedUser = await authService.updateAccount(
      userId,
      req.body,
    );

    res.status(200).json(
      createResponse(
        true,
        "Account details updated successfully",
        { user: updatedUser },
      ),
    );
  } catch (error) {
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json(createResponse(false, error.message, null));
      return;
    }

    console.error("Update Account Controller Error:", error);
    res.status(500).json(
      createResponse(
        false,
        "Something went wrong while updating account details",
        null,
      ),
    );
  }
};

