import { RequestHandler, Response } from "express";
import { ApiResponse, createResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import * as bookmarkService from "./bookmark.service";

type AuthenticatedRequest = { user: { id: string } };

const respondWithError = (
  res: Response<ApiResponse>,
  error: unknown,
  operation: string,
) => {
  if (error instanceof AppError) {
    res
      .status(error.statusCode)
      .json(createResponse(false, error.message, null));
    return;
  }

  console.error(`${operation} Controller Error:`, error);
  res
    .status(500)
    .json(createResponse(false, `Something went wrong while ${operation}`, null));
};

export const createBookmark: RequestHandler<
  { eventId: string },
  ApiResponse
> = async (req, res) => {
  const userId = (req as typeof req & AuthenticatedRequest).user.id;

  try {
    const bookmark = await bookmarkService.createBookmark(
      userId,
      req.params.eventId,
    );
    res
      .status(201)
      .json(
        createResponse(true, "Event bookmarked successfully", { bookmark }),
      );
  } catch (error) {
    respondWithError(res, error, "creating bookmark");
  }
};

export const deleteBookmark: RequestHandler<
  { eventId: string },
  ApiResponse
> = async (req, res) => {
  const userId = (req as typeof req & AuthenticatedRequest).user.id;

  try {
    const result = await bookmarkService.deleteBookmark(
      userId,
      req.params.eventId,
    );
    res
      .status(200)
      .json(createResponse(true, "Bookmark removed successfully", result));
  } catch (error) {
    respondWithError(res, error, "removing bookmark");
  }
};

export const getMyBookmarks: RequestHandler<
  unknown,
  ApiResponse,
  unknown,
  unknown
> = async (req, res) => {
  const userId = (req as typeof req & AuthenticatedRequest).user.id;

  try {
    const result = await bookmarkService.getMyBookmarks(userId, req.query);
    res
      .status(200)
      .json(createResponse(true, "Bookmarks retrieved successfully", result));
  } catch (error) {
    respondWithError(res, error, "retrieving bookmarks");
  }
};

export const getBookmarkStatus: RequestHandler<
  { eventId: string },
  ApiResponse
> = async (req, res) => {
  const userId = (req as typeof req & AuthenticatedRequest).user.id;

  try {
    const result = await bookmarkService.getBookmarkStatus(
      userId,
      req.params.eventId,
    );
    res
      .status(200)
      .json(createResponse(true, "Bookmark status retrieved successfully", result));
  } catch (error) {
    respondWithError(res, error, "retrieving bookmark status");
  }
};
