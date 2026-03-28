/*
  Warnings:

  - Added the required column `userId` to the `topographic_symbols` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "topographic_symbols" ADD COLUMN     "userId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "topographic_symbols" ADD CONSTRAINT "topographic_symbols_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
