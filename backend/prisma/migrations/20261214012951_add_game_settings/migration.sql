-- CreateEnum
CREATE TYPE "GamePrivacy" AS ENUM ('PUBLIC', 'PASSWORD_PROTECTED', 'FRIENDS_ONLY');

-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "gamePrivacy" "GamePrivacy" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'Untitled Game',
ADD COLUMN     "ownerId" INTEGER,
ADD COLUMN     "password" TEXT;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
