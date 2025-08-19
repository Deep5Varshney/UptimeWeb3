-- AlterTable
ALTER TABLE "public"."Validator" ALTER COLUMN "pendingPayouts" SET DEFAULT 0,
ALTER COLUMN "pendingPayouts" SET DATA TYPE DOUBLE PRECISION;
