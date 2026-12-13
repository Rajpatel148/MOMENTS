ALTER TABLE "events" ADD COLUMN "photoUpdatedAt" TIMESTAMP(3);

CREATE TABLE "event_photos" (
    "eventId" UUID NOT NULL,
    "mimeType" VARCHAR(32) NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_photos_pkey" PRIMARY KEY ("eventId")
);

ALTER TABLE "event_photos"
ADD CONSTRAINT "event_photos_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "events"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
