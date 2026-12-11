import { Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import * as authRepository from "./auth.repository";
import { updateAccountSchema } from "./auth.validation";

export const updateAccount = async (
  userId: string,
  body: unknown
) => {
  if (!userId) {
    throw new AppError("Unauthorized user", 401);
  }

  const validation = updateAccountSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      validation.error.issues[0]?.message ||
        "Invalid account details",
      400
    );
  }

  try {
    return await authRepository.updateAccount(
      userId,
      validation.data
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === "P2002") {
        throw new AppError("Email is already registered", 409);
      }

      if (error.code === "P2025") {
        throw new AppError("User not found", 404);
      }
    }

    throw error;
  }
};
