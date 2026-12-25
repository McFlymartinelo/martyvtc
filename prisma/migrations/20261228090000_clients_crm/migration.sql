-- AlterTable
ALTER TABLE "User" ADD COLUMN     "adresseHabituelle" TEXT,
ADD COLUMN     "etiquettes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "NoteClient" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "texte" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteClient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NoteClient_userId_createdAt_idx" ON "NoteClient"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "NoteClient" ADD CONSTRAINT "NoteClient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

