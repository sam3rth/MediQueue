-- Repair tokens that were previously consumed by emergency entries.
-- Normal patients are renumbered in their existing service order; emergency
-- entries remain numberless and do not take a place in the token sequence.
UPDATE "Queue"
SET "queueNumber" = NULL
WHERE "isEmergency" = true;

WITH ordered_normals AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY "sessionId"
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    ) AS token_number
  FROM "Queue"
  WHERE "isEmergency" = false
)
UPDATE "Queue" AS queue
SET "queueNumber" = -ordered_normals.token_number
FROM ordered_normals
WHERE queue.id = ordered_normals.id;

WITH ordered_normals AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY "sessionId"
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    ) AS token_number
  FROM "Queue"
  WHERE "isEmergency" = false
)
UPDATE "Queue" AS queue
SET "queueNumber" = ordered_normals.token_number
FROM ordered_normals
WHERE queue.id = ordered_normals.id;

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
