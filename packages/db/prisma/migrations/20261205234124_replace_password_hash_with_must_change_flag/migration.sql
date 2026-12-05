/*
  Warnings:

  - You are about to drop the column `initialPasswordHash` on the `user` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "user" DROP COLUMN "initialPasswordHash",
ADD COLUMN     "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;
