-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('ADMIN', 'VALIDATOR');

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "role" "public"."UserRole" NOT NULL DEFAULT 'ADMIN';
