
import { RequestHandler } from "express";
import { ApiResponse, createResponse } from "../utils/apiResponse";
import prisma from "../utils/prismaInstance";
import bcrypt from "bcryptjs";


export const register: RequestHandler<
  unknown,
  ApiResponse,
  unknown,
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
    } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      city?: string;
      state?: string;
      country?: string;
    };

    // Validate required fields
    if (!name || !email || !password) {
      res.status(400).json(
        createResponse(
          false,
          "Name, email and password are required",
          null,
        ),
      );
      return;
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      res.status(409).json(
        createResponse(
          false,
          "User with this email already exists",
          null,
        ),
      );
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,

        // Optional location fields
        city: city?.trim() || null,
        state: state?.trim() || null,
        country: country?.trim() || null,

        // role defaults to USER in Prisma schema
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

    res.status(201).json(
      createResponse(
        true,
        "User registered successfully",
        user,
      ),
    );
  } catch (error) {
    console.error("Register Error:", error);

    res.status(500).json(
      createResponse(
        false,
        "Internal server error",
        null,
      ),
    );
  }
};