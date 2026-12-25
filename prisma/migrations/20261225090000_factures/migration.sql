-- CreateEnum
CREATE TYPE "TypeFacture" AS ENUM ('FACTURE', 'AVOIR');

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "factureId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "adresseFacturation" TEXT;

-- CreateTable
CREATE TABLE "Facture" (
    "id" TEXT NOT NULL,
    "type" "TypeFacture" NOT NULL DEFAULT 'FACTURE',
    "annee" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "clientNom" TEXT NOT NULL,
    "clientSociete" TEXT,
    "clientAdresse" TEXT,
    "clientEmail" TEXT,
    "lignes" JSONB NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "tvaPourcent" INTEGER NOT NULL,
    "emiseLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "echeance" TIMESTAMP(3) NOT NULL,
    "mention" TEXT,
    "jeton" TEXT NOT NULL,
    "envoyeLe" TIMESTAMP(3),
    "factureOrigineId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Facture_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Facture_jeton_key" ON "Facture"("jeton");

-- CreateIndex
CREATE UNIQUE INDEX "Facture_factureOrigineId_key" ON "Facture"("factureOrigineId");

-- CreateIndex
CREATE INDEX "Facture_userId_idx" ON "Facture"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Facture_type_annee_sequence_key" ON "Facture"("type", "annee", "sequence");

-- CreateIndex
CREATE INDEX "Reservation_factureId_idx" ON "Reservation"("factureId");

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_factureOrigineId_fkey" FOREIGN KEY ("factureOrigineId") REFERENCES "Facture"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

