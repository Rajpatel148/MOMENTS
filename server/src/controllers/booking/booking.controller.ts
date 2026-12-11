import { RequestHandler } from "express";
import { ApiResponse, createResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import * as bookingService from "./booking.service";

export const getMyBookings: RequestHandler<unknown, ApiResponse, unknown> = async (
  req,
  res,
) => {
  const userId = (req as typeof req & { user: { id: string } }).user.id;

  try {
    const result = await bookingService.getMyBookings(userId, req.query);
    res
      .status(200)
      .json(createResponse(true, "Bookings retrieved successfully", result));
  } catch (error) {
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json(createResponse(false, error.message, null));
      return;
    }

    console.error("Get My Bookings Controller Error:", error);
    res
      .status(500)
      .json(
        createResponse(
          false,
          "Something went wrong while retrieving bookings",
          null,
        ),
      );
  }
};
