/*
  Warnings:

  - You are about to drop the `designs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `schema_steps` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `trusses` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "designs" DROP CONSTRAINT "designs_created_by_fkey";

-- DropForeignKey
ALTER TABLE "designs" DROP CONSTRAINT "designs_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "trusses" DROP CONSTRAINT "trusses_universe_id_fkey";

-- DropForeignKey
ALTER TABLE "trusses" DROP CONSTRAINT "trusses_updated_by_fkey";

-- DropTable
DROP TABLE "designs";

-- DropTable
DROP TABLE "schema_steps";

-- DropTable
DROP TABLE "trusses";

-- CreateTable
CREATE TABLE "universe_parts" (
    "universe_id" INTEGER NOT NULL,
    "part" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_parts_pkey" PRIMARY KEY ("universe_id","part")
);

-- AddForeignKey
ALTER TABLE "universe_parts" ADD CONSTRAINT "universe_parts_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universe_parts" ADD CONSTRAINT "universe_parts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
