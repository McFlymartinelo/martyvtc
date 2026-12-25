-- CreateEnum
CREATE TYPE "StatutDevis" AS ENUM ('BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE');

-- CreateTable
CREATE TABLE "Devis" (
    "id" TEXT NOT NULL,
    "annee" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "statut" "StatutDevis" NOT NULL DEFAULT 'BROUILLON',
    "objet" TEXT,
    "dateHeure" TIMESTAMP(3),
    "depart" TEXT,
    "arrivee" TEXT,
    "typeCourse" TEXT NOT NULL DEFAULT 'ville',
    "zoneDepart" TEXT,
    "zoneArrivee" TEXT,
    "kilometres" INTEGER,
    "dureeMinutes" INTEGER,
    "nombrePassagers" INTEGER NOT NULL DEFAULT 1,
    "heuresDisposition" INTEGER,
    "siegeEnfant" BOOLEAN NOT NULL DEFAULT false,
    "lignes" JSONB NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "validiteJours" INTEGER NOT NULL DEFAULT 15,
    "message" TEXT,
    "jeton" TEXT NOT NULL,
    "envoyeLe" TIMESTAMP(3),
    "reponduLe" TIMESTAMP(3),
    "reservationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Devis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Devis_jeton_key" ON "Devis"("jeton");

-- CreateIndex
CREATE UNIQUE INDEX "Devis_reservationId_key" ON "Devis"("reservationId");

-- CreateIndex
CREATE INDEX "Devis_userId_idx" ON "Devis"("userId");

-- CreateIndex
CREATE INDEX "Devis_statut_idx" ON "Devis"("statut");

-- CreateIndex
CREATE UNIQUE INDEX "Devis_annee_sequence_key" ON "Devis"("annee", "sequence");

-- AddForeignKey
ALTER TABLE "Devis" ADD CONSTRAINT "Devis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Devis" ADD CONSTRAINT "Devis_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

