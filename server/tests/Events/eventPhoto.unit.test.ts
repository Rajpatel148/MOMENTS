import type { Request, Response } from "express";

const mockFindUnique = jest.fn();
const mockFindEvent = jest.fn();
const mockUpsert = jest.fn();
const mockUpdate = jest.fn();
const mockDeleteMany = jest.fn();
const mockTransaction = jest.fn();

jest.mock("../../src/utils/prismaInstance", () => ({
  __esModule: true,
  default: {
    eventPhoto: {
      findUnique: mockFindUnique,
      upsert: mockUpsert,
      deleteMany: mockDeleteMany,
    },
    event: { findUnique: mockFindEvent, update: mockUpdate },
    $transaction: mockTransaction,
  },
}));

import {
  deleteEventPhoto,
  getEventPhoto,
  uploadEventPhoto,
} from "../../src/controllers/events/eventPhoto.controller";

const eventId = "a6c57bb4-318d-43ea-a66a-a54bd23b665d";

function makeResponse() {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
    setHeader: jest.fn(),
    type: jest.fn(),
    send: jest.fn(),
    end: jest.fn(),
  };
  response.status.mockReturnValue(response);
  response.json.mockReturnValue(response);
  response.type.mockReturnValue(response);
  response.send.mockReturnValue(response);
  return response;
}

async function invoke(
  handler: typeof getEventPhoto | typeof uploadEventPhoto | typeof deleteEventPhoto,
  request: Partial<Request>,
) {
  const response = makeResponse();
  await handler(
    request as Request<{ id: string }>,
    response as unknown as Response,
    jest.fn(),
  );
  return response;
}

describe("event photo controller", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects invalid event IDs without querying the database", async () => {
    const response = await invoke(getEventPhoto, {
      params: { id: "not-a-uuid" },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when no photo exists", async () => {
    mockFindUnique.mockResolvedValue(null);
    const response = await invoke(getEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(404);
  });

  it("returns 500 when loading the photo fails", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockFindUnique.mockRejectedValue(new Error("database failure"));

    const response = await invoke(getEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(500);
    log.mockRestore();
  });

  it("serves photo bytes with cache and content security headers", async () => {
    const updatedAt = new Date("2026-01-01T00:00:00Z");
    const bytes = Buffer.from([1, 2, 3]);
    mockFindUnique.mockResolvedValue({ data: bytes, mimeType: "image/jpeg", updatedAt });

    const response = await invoke(getEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(response.setHeader).toHaveBeenCalledWith("ETag", `"${updatedAt.getTime().toString(16)}"`);
    expect(response.setHeader).toHaveBeenCalledWith("X-Content-Type-Options", "nosniff");
    expect(response.type).toHaveBeenCalledWith("image/jpeg");
    expect(response.send).toHaveBeenCalledWith(bytes);
  });

  it("returns 304 when the photo ETag matches", async () => {
    const updatedAt = new Date("2026-01-01T00:00:00Z");
    mockFindUnique.mockResolvedValue({ data: Buffer.from([1]), mimeType: "image/jpeg", updatedAt });

    const response = await invoke(getEventPhoto, {
      params: { id: eventId },
      headers: { "if-none-match": `"${updatedAt.getTime().toString(16)}"` },
    });

    expect(response.status).toHaveBeenCalledWith(304);
    expect(response.end).toHaveBeenCalled();
  });

  it("rejects missing image data", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/png" },
      body: Buffer.alloc(0),
    });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(mockFindEvent).not.toHaveBeenCalled();
  });

  it("rejects a non-Buffer request body", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/png" },
      body: "not-buffer",
    });

    expect(response.status).toHaveBeenCalledWith(400);
  });

  it("rejects content types outside the supported image formats", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/gif" },
      body: Buffer.from("GIF89a"),
    });

    expect(response.status).toHaveBeenCalledWith(415);
  });

  it("rejects an upload without a content type", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: {},
      body: Buffer.from([0xff, 0xd8, 0xff]),
    });

    expect(response.status).toHaveBeenCalledWith(415);
  });

  it("rejects mismatched image signatures", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/png" },
      body: Buffer.from("not a png"),
    });

    expect(response.status).toHaveBeenCalledWith(415);
  });

  it("rejects uploads larger than 4 MB", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/png" },
      body: Buffer.alloc(4 * 1024 * 1024 + 1),
    });

    expect(response.status).toHaveBeenCalledWith(413);
  });

  it("stores a valid PNG and updates the event photo timestamp", async () => {
    mockFindEvent.mockResolvedValue({ id: eventId });
    mockTransaction.mockResolvedValue([]);
    const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/png" },
      body: pngHeader,
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { eventId },
      create: expect.objectContaining({ mimeType: "image/png" }),
    }));
    expect(response.status).toHaveBeenCalledWith(200);
  });

  it("stores a valid WebP image", async () => {
    mockFindEvent.mockResolvedValue({ id: eventId });
    mockTransaction.mockResolvedValue([]);
    const webpHeader = Buffer.from("RIFF0000WEBP");

    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/webp" },
      body: webpHeader,
    });

    expect(response.status).toHaveBeenCalledWith(200);
    expect(mockUpsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ mimeType: "image/webp" }),
    }));
  });

  it("rejects upload requests with an invalid event ID", async () => {
    const response = await invoke(uploadEventPhoto, {
      params: { id: "bad-id" },
      headers: { "content-type": "image/png" },
      body: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(mockFindEvent).not.toHaveBeenCalled();
  });

  it("returns 500 when saving the photo fails", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockFindEvent.mockResolvedValue({ id: eventId });
    mockTransaction.mockRejectedValue(new Error("database failure"));

    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/jpeg" },
      body: Buffer.from([0xff, 0xd8, 0xff]),
    });

    expect(response.status).toHaveBeenCalledWith(500);
    log.mockRestore();
  });

  it("returns 404 when uploading to an unknown event", async () => {
    mockFindEvent.mockResolvedValue(null);
    const response = await invoke(uploadEventPhoto, {
      params: { id: eventId },
      headers: { "content-type": "image/jpeg" },
      body: Buffer.from([0xff, 0xd8, 0xff]),
    });

    expect(response.status).toHaveBeenCalledWith(404);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("removes a photo from an existing event", async () => {
    mockFindEvent.mockResolvedValue({ id: eventId });
    mockTransaction.mockResolvedValue([]);
    const response = await invoke(deleteEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(mockDeleteMany).toHaveBeenCalledWith({ where: { eventId } });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: eventId },
      data: { photoUpdatedAt: null },
    });
    expect(response.status).toHaveBeenCalledWith(200);
  });

  it("returns 404 when removing a photo from a missing event", async () => {
    mockFindEvent.mockResolvedValue(null);
    const response = await invoke(deleteEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(404);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("rejects delete requests with an invalid event ID", async () => {
    const response = await invoke(deleteEventPhoto, {
      params: { id: "bad-id" },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(mockFindEvent).not.toHaveBeenCalled();
  });

  it("returns 500 when deleting a photo fails", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockFindEvent.mockResolvedValue({ id: eventId });
    mockTransaction.mockRejectedValue(new Error("database failure"));

    const response = await invoke(deleteEventPhoto, {
      params: { id: eventId },
      headers: {},
    });

    expect(response.status).toHaveBeenCalledWith(500);
    log.mockRestore();
  });
});
