-- Emergency patients are prioritized by sortOrder and deliberately do not
-- receive a patient-facing token number.
ALTER TABLE "Queue" ALTER COLUMN "queueNumber" DROP NOT NULL;

UPDATE "Queue"
SET "queueNumber" = NULL
WHERE "isEmergency" = true;

-- Keep the next normal-patient token above all tokens already issued in a
-- session, so existing patient numbers are never reused.
UPDATE "QueueCounter" AS counter
SET "currentNumber" = COALESCE(
  (
    SELECT MAX(queue."queueNumber")
    FROM "Queue" AS queue
    WHERE queue."sessionId" = counter."sessionId"
      AND queue."isEmergency" = false
  ),
  0
);
