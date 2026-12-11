import { RequestHandler } from "express";
import { ApiResponse, createResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import * as bookingService from "./booking.service";
import { bookingIdSchema } from "./booking.validation";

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


export const cancelBooking: RequestHandler<
  { id: string },
  ApiResponse
> = async (req, res) => {
  const userId = (req as typeof req & { user: { id: string } }).user.id;

  try {
    const bookingIdResult = bookingIdSchema.safeParse(req.params.id);
    if (!bookingIdResult.success) {
      res
        .status(400)
        .json(
          createResponse(
            false,
            bookingIdResult.error.issues[0]?.message ?? "Invalid booking ID",
            null,
          ),
        );
      return;
    }

    const result = await bookingService.cancelBooking(
      bookingIdResult.data,
      userId,
    );

    switch (result.type) {
      case "SUCCESS":
        res
          .status(200)
          .json(
            createResponse(
              true,
              "Booking cancelled successfully",
              result,
            ),
          );
        return;
      case "NOT_FOUND":
        res
          .status(404)
          .json(createResponse(false, "Booking not found", null));
        return;
      case "ALREADY_CANCELLED":
        res
          .status(409)
          .json(
            createResponse(false, "Booking has already been cancelled", null),
          );
        return;
      case "EVENT_STARTED":
        res
          .status(400)
          .json(
            createResponse(
              false,
              "Cannot cancel a booking after the event has started",
              null,
            ),
          );
        return;
    }
  } catch (error) {
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json(createResponse(false, error.message, null));
      return;
    }

    console.error("Cancel Booking Controller Error:", error);
    res
      .status(500)
      .json(
        createResponse(
          false,
          "Something went wrong while cancelling the booking",
          null,
        ),
      );
  }
};
