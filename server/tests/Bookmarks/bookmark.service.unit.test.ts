const mockEventFindUnique = jest.fn();
const mockBookmarkCreate = jest.fn();
const mockBookmarkDeleteMany = jest.fn();
const mockBookmarkFindMany = jest.fn();
const mockBookmarkCount = jest.fn();
const mockTransaction = jest.fn();
const mockBookmarksQuerySafeParse = jest.fn();

jest.mock("../../src/utils/prismaInstance", () => ({
  __esModule: true,
  default: {
    event: { findUnique: mockEventFindUnique },
    eventBookmark: {
      create: mockBookmarkCreate,
      deleteMany: mockBookmarkDeleteMany,
      findMany: mockBookmarkFindMany,
      count: mockBookmarkCount,
    },
    $transaction: mockTransaction,
  },
}));

jest.mock("../../src/controllers/bookmarks/bookmark.validation", () => {
  const actual = jest.requireActual("../../src/controllers/bookmarks/bookmark.validation");
  return {
    ...actual,
    myBookmarksQuerySchema: { safeParse: mockBookmarksQuerySafeParse },
  };
});

import {
  createBookmark,
  deleteBookmark,
  getBookmarkStatus,
  getMyBookmarks,
} from "../../src/controllers/bookmarks/bookmark.service";
import { AppError } from "../../src/utils/AppError";
import { Prisma } from "@prisma/client";

const eventId = "a6c57bb4-318d-43ea-a66a-a54bd23b665d";

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("Database constraint error", {
    code,
    clientVersion: "test",
  });
}

describe("bookmark service unit coverage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTransaction.mockImplementation(async (operations: Promise<unknown>[]) => Promise.all(operations));
    mockBookmarksQuerySafeParse.mockImplementation((query: Record<string, unknown>) => ({
      success: true,
      data: {
        page: Number(query.page ?? 1),
        limit: Number(query.limit ?? 10),
      },
    }));
  });

  it("rejects malformed event IDs before querying the database", async () => {
    await expect(createBookmark("user-1", "invalid")).rejects.toMatchObject({ statusCode: 400 });
    expect(mockEventFindUnique).not.toHaveBeenCalled();
  });

  it("returns not found when creating a bookmark for a missing event", async () => {
    mockEventFindUnique.mockResolvedValue(null);

    await expect(createBookmark("user-1", eventId)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("creates a bookmark for a valid event", async () => {
    const bookmark = { id: "bookmark-1", userId: "user-1", eventId };
    mockEventFindUnique.mockResolvedValue({ id: eventId });
    mockBookmarkCreate.mockResolvedValue(bookmark);

    await expect(createBookmark("user-1", eventId)).resolves.toBe(bookmark);
  });

  it("maps duplicate bookmark constraints to conflict", async () => {
    mockEventFindUnique.mockResolvedValue({ id: eventId });
    mockBookmarkCreate.mockRejectedValue(prismaError("P2002"));

    await expect(createBookmark("user-1", eventId)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("maps missing related event constraints to not found", async () => {
    mockEventFindUnique.mockResolvedValue({ id: eventId });
    mockBookmarkCreate.mockRejectedValue(prismaError("P2003"));

    await expect(createBookmark("user-1", eventId)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("rethrows unexpected create errors unchanged", async () => {
    const error = new Error("database unavailable");
    mockEventFindUnique.mockResolvedValue({ id: eventId });
    mockBookmarkCreate.mockRejectedValue(error);

    await expect(createBookmark("user-1", eventId)).rejects.toBe(error);
  });

  it("rejects delete when the bookmark does not exist", async () => {
    mockBookmarkDeleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteBookmark("user-1", eventId)).rejects.toBeInstanceOf(AppError);
  });

  it("deletes an existing bookmark", async () => {
    mockBookmarkDeleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteBookmark("user-1", eventId)).resolves.toEqual({ eventId });
  });

  it("rejects invalid pagination for bookmark listing", async () => {
    mockBookmarksQuerySafeParse.mockReturnValue({
      success: false,
      error: { issues: [{ message: "Page must be a number" }] },
    });
    await expect(getMyBookmarks("user-1", { page: "bad" })).rejects.toMatchObject({
      statusCode: 400,
      message: "Page must be a number",
    });
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("uses the fallback message when a pagination issue list is empty", async () => {
    mockBookmarksQuerySafeParse.mockReturnValue({ success: false, error: { issues: [] } });

    await expect(getMyBookmarks("user-1", {})).rejects.toMatchObject({
      statusCode: 400,
      message: "Invalid pagination parameters",
    });
  });

  it("returns bookmarks and page counts for a valid query", async () => {
    const rows = [{ id: "bookmark-1" }];
    mockBookmarkFindMany.mockResolvedValue(rows);
    mockBookmarkCount.mockResolvedValue(3);

    await expect(getMyBookmarks("user-1", { page: 2, limit: 2 })).resolves.toEqual({
      bookmarks: rows,
      pagination: { page: 2, limit: 2, total: 3, totalPages: 2 },
    });
  });

  it("reports a missing event for bookmark status", async () => {
    mockEventFindUnique.mockResolvedValue(null);

    await expect(getBookmarkStatus("user-1", eventId)).rejects.toMatchObject({ statusCode: 404 });
  });

  it.each([
    [[], false],
    [[{ id: "bookmark-1" }], true],
  ])("returns whether the current user bookmarked the event", async (bookmarks, expected) => {
    mockEventFindUnique.mockResolvedValue({ bookmarks });

    await expect(getBookmarkStatus("user-1", eventId)).resolves.toEqual({ isBookmarked: expected });
  });
});
