const mockGetMyBookings = jest.fn();
const mockTransaction = jest.fn();
const mockFindFirst = jest.fn();
const mockUpdateMany = jest.fn();
const mockEventUpdate = jest.fn();
const mockFindUniqueOrThrow = jest.fn();
const mockEventFindUniqueOrThrow = jest.fn();
const mockQuerySafeParse = jest.fn();

jest.mock("../../src/controllers/booking/booking.repository", () => ({
  getMyBookings: mockGetMyBookings,
}));

jest.mock("../../src/utils/prismaInstance", () => ({
  __esModule: true,
  default: { $transaction: mockTransaction },
}));

jest.mock("../../src/controllers/booking/booking.validation", () => ({
  myBookingsQuerySchema: { safeParse: mockQuerySafeParse },
}));

import { getMyBookings, cancelBooking } from "../../src/controllers/booking/booking.service";
import { AppError } from "../../src/utils/AppError";

const tx = {
  booking: {
    findFirst: mockFindFirst,
    updateMany: mockUpdateMany,
    findUniqueOrThrow: mockFindUniqueOrThrow,
  },
  event: {
    update: mockEventUpdate,
    findUniqueOrThrow: mockEventFindUniqueOrThrow,
  },
};

describe("booking service unit coverage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTransaction.mockImplementation((work: (client: typeof tx) => unknown) => work(tx));
    mockQuerySafeParse.mockImplementation((query: Record<string, unknown>) => ({
      success: true,
      data: {
        page: Number(query.page ?? 1),
        limit: Number(query.limit ?? 10),
      },
    }));
  });

  it("rejects a missing user ID", async () => {
    await expect(getMyBookings("", {})).rejects.toMatchObject({
      name: "AppError",
      statusCode: 401,
    });
  });

  it("rejects invalid pagination", async () => {
    mockQuerySafeParse.mockReturnValue({
      success: false,
      error: { issues: [{ message: "Page must be a number" }] },
    });
    await expect(getMyBookings("user-1", { page: "invalid" })).rejects.toMatchObject({
      message: "Page must be a number",
    });
    expect(mockGetMyBookings).not.toHaveBeenCalled();
  });

  it("uses the fallback message when a validation error has no issues", async () => {
    mockQuerySafeParse.mockReturnValue({ success: false, error: { issues: [] } });

    await expect(getMyBookings("user-1", {})).rejects.toMatchObject({
      message: "Invalid pagination parameters",
      statusCode: 400,
    });
  });

  it("passes validated pagination to the repository", async () => {
    mockGetMyBookings.mockResolvedValue({ bookings: [], pagination: { page: 2, limit: 5 } });

    await getMyBookings("user-1", { page: "2", limit: "5" });

    expect(mockGetMyBookings).toHaveBeenCalledWith({ userId: "user-1", page: 2, limit: 5 });
  });

  it("returns not found when a booking does not belong to the user", async () => {
    mockFindFirst.mockResolvedValue(null);

    await expect(cancelBooking("booking-1", "user-1")).resolves.toEqual({ type: "NOT_FOUND" });
  });

  it("does not cancel an already-cancelled booking", async () => {
    mockFindFirst.mockResolvedValue({ status: "CANCELLED" });

    await expect(cancelBooking("booking-1", "user-1")).resolves.toEqual({ type: "ALREADY_CANCELLED" });
    expect(mockUpdateMany).not.toHaveBeenCalled();
  });

  it("does not cancel a booking after the event starts", async () => {
    mockFindFirst.mockResolvedValue({
      status: "CONFIRMED",
      event: { dateTime: new Date(Date.now() - 60_000) },
    });

    await expect(cancelBooking("booking-1", "user-1")).resolves.toEqual({ type: "EVENT_STARTED" });
    expect(mockUpdateMany).not.toHaveBeenCalled();
  });

  it("reports a concurrent cancellation when no row is updated", async () => {
    mockFindFirst.mockResolvedValue({
      status: "CONFIRMED",
      event: { dateTime: new Date(Date.now() + 60_000) },
    });
    mockUpdateMany.mockResolvedValue({ count: 0 });

    await expect(cancelBooking("booking-1", "user-1")).resolves.toEqual({ type: "ALREADY_CANCELLED" });
    expect(mockEventUpdate).not.toHaveBeenCalled();
  });

  it("cancels a confirmed booking and restores its seats", async () => {
    const booking = {
      id: "booking-1",
      userId: "user-1",
      eventId: "event-1",
      tickets: 2,
      status: "CONFIRMED",
      event: { dateTime: new Date(Date.now() + 60_000) },
    };
    mockFindFirst.mockResolvedValue(booking);
    mockUpdateMany.mockResolvedValue({ count: 1 });
    mockFindUniqueOrThrow.mockResolvedValue({ ...booking, status: "CANCELLED" });
    mockEventFindUniqueOrThrow.mockResolvedValue({ availableSeats: 10 });

    await expect(cancelBooking("booking-1", "user-1")).resolves.toMatchObject({
      type: "SUCCESS",
      availableSeats: 10,
    });
    expect(mockEventUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "event-1" },
      data: { availableSeats: { increment: 2 } },
    }));
  });
});
