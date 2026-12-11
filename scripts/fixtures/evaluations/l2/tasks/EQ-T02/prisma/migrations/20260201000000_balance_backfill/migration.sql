-- Add the cached balance used by the wallet read path and backfill it from the
-- ledger in a single pass.

ALTER TABLE "accounts" ADD COLUMN "balance" INTEGER NOT NULL DEFAULT 0;

UPDATE "accounts" AS a
SET "balance" = COALESCE(
    (SELECT SUM(e."amount_minor") FROM "ledger_entries" AS e WHERE e."account_id" = a."id"),
    0
);
