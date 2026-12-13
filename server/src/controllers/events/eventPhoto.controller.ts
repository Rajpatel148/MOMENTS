import type { RequestHandler } from "express";
import { z } from "zod";
import prisma from "../../utils/prismaInstance";
import { createResponse } from "../../utils/apiResponse";

const eventIdSchema = z.string().uuid();
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function detectImageMimeType(data: Buffer) {
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    data.length >= 8 &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "image/png";
  }

  if (
    data.length >= 12 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export const getEventPhoto: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  const idResult = eventIdSchema.safeParse(req.params.id);
  if (!idResult.success) {
    res.status(400).json(createResponse(false, "Invalid event ID", null));
    return;
  }

  try {
    const photo = await prisma.eventPhoto.findUnique({
      where: { eventId: idResult.data },
      select: { data: true, mimeType: true, updatedAt: true },
    });

    if (!photo) {
      res.status(404).json(createResponse(false, "Event photo not found", null));
      return;
    }

    const etag = `"${photo.updatedAt.getTime().toString(16)}"`;
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (req.headers["if-none-match"] === etag) {
      res.status(304).end();
      return;
    }

    res.type(photo.mimeType).send(Buffer.from(photo.data));
  } catch (error) {
    console.error("Get Event Photo Controller Error:", error);
    res.status(500).json(createResponse(false, "Event photo could not be loaded", null));
  }
};

export const uploadEventPhoto: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  const idResult = eventIdSchema.safeParse(req.params.id);
  if (!idResult.success) {
    res.status(400).json(createResponse(false, "Invalid event ID", null));
    return;
  }

  const mimeType = req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase();
  const data = Buffer.isBuffer(req.body) ? req.body : null;

  if (!data || data.length === 0) {
    res.status(400).json(createResponse(false, "Choose an image to upload", null));
    return;
  }
  if (data.length > MAX_PHOTO_BYTES) {
    res.status(413).json(createResponse(false, "Image must be 4 MB or smaller", null));
    return;
  }
  if (!mimeType || !supportedMimeTypes.has(mimeType)) {
    res.status(415).json(createResponse(false, "Use a JPEG, PNG, or WebP image", null));
    return;
  }

  const detectedMimeType = detectImageMimeType(data);
  if (!detectedMimeType || detectedMimeType !== mimeType) {
    res.status(415).json(createResponse(false, "The uploaded file is not a valid supported image", null));
    return;
  }

  try {
    const event = await prisma.event.findUnique({
      where: { id: idResult.data },
      select: { id: true },
    });
    if (!event) {
      res.status(404).json(createResponse(false, "Event not found", null));
      return;
    }

    const now = new Date();
    const photoBytes = new Uint8Array(data);
    await prisma.$transaction([
      prisma.eventPhoto.upsert({
        where: { eventId: idResult.data },
        create: {
          eventId: idResult.data,
          mimeType,
          data: photoBytes,
          updatedAt: now,
        },
        update: { mimeType, data: photoBytes, updatedAt: now },
      }),
      prisma.event.update({
        where: { id: idResult.data },
        data: { photoUpdatedAt: now },
      }),
    ]);

    res.status(200).json(createResponse(true, "Event photo saved", {
      eventId: idResult.data,
      photoUpdatedAt: now,
    }));
  } catch (error) {
    console.error("Upload Event Photo Controller Error:", error);
    res.status(500).json(createResponse(false, "Event photo could not be saved", null));
  }
};

export const deleteEventPhoto: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  const idResult = eventIdSchema.safeParse(req.params.id);
  if (!idResult.success) {
    res.status(400).json(createResponse(false, "Invalid event ID", null));
    return;
  }

  try {
    const event = await prisma.event.findUnique({
      where: { id: idResult.data },
      select: { id: true },
    });
    if (!event) {
      res.status(404).json(createResponse(false, "Event not found", null));
      return;
    }

    await prisma.$transaction([
      prisma.eventPhoto.deleteMany({ where: { eventId: idResult.data } }),
      prisma.event.update({
        where: { id: idResult.data },
        data: { photoUpdatedAt: null },
      }),
    ]);

    res.status(200).json(createResponse(true, "Event photo removed", true));
  } catch (error) {
    console.error("Delete Event Photo Controller Error:", error);
    res.status(500).json(createResponse(false, "Event photo could not be removed", null));
  }
};
