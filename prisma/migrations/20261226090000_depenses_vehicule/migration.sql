-- CreateTable
CREATE TABLE "Depense" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "categorie" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "fournisseur" TEXT,
    "montantCents" INTEGER NOT NULL,
    "tvaPourcent" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "modePaiement" TEXT NOT NULL DEFAULT 'carte',
    "kilometrage" INTEGER,
    "litres" DOUBLE PRECISION,
    "vehiculeId" TEXT,
    "justificatifId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Depense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicule" (
    "id" TEXT NOT NULL,
    "modele" TEXT NOT NULL,
    "immatriculation" TEXT NOT NULL,
    "couleur" TEXT,
    "places" INTEGER NOT NULL DEFAULT 4,
    "energie" TEXT,
    "miseEnCirculation" TIMESTAMP(3),
    "kmProchaineRevision" INTEGER,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleveKm" (
    "id" TEXT NOT NULL,
    "vehiculeId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "km" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReleveKm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentPro" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "reference" TEXT,
    "echeance" TIMESTAMP(3),
    "notes" TEXT,
    "vehiculeId" TEXT,
    "justificatifId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentPro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Justificatif" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "contenu" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Justificatif_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Depense_justificatifId_key" ON "Depense"("justificatifId");

-- CreateIndex
CREATE INDEX "Depense_date_idx" ON "Depense"("date");

-- CreateIndex
CREATE INDEX "ReleveKm_vehiculeId_date_idx" ON "ReleveKm"("vehiculeId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPro_justificatifId_key" ON "DocumentPro"("justificatifId");

-- CreateIndex
CREATE INDEX "DocumentPro_echeance_idx" ON "DocumentPro"("echeance");

-- AddForeignKey
ALTER TABLE "Depense" ADD CONSTRAINT "Depense_vehiculeId_fkey" FOREIGN KEY ("vehiculeId") REFERENCES "Vehicule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Depense" ADD CONSTRAINT "Depense_justificatifId_fkey" FOREIGN KEY ("justificatifId") REFERENCES "Justificatif"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleveKm" ADD CONSTRAINT "ReleveKm_vehiculeId_fkey" FOREIGN KEY ("vehiculeId") REFERENCES "Vehicule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPro" ADD CONSTRAINT "DocumentPro_vehiculeId_fkey" FOREIGN KEY ("vehiculeId") REFERENCES "Vehicule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPro" ADD CONSTRAINT "DocumentPro_justificatifId_fkey" FOREIGN KEY ("justificatifId") REFERENCES "Justificatif"("id") ON DELETE SET NULL ON UPDATE CASCADE;

