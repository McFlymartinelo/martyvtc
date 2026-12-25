-- AlterTable
ALTER TABLE "Paiement" ADD COLUMN     "mode" TEXT NOT NULL DEFAULT 'stripe';

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "dureeMinutes" INTEGER,
ADD COLUMN     "kilometres" INTEGER,
ADD COLUMN     "nombreBagages" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "notesInternes" TEXT,
ADD COLUMN     "numero" SERIAL NOT NULL,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'site';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "notesClient" TEXT,
ADD COLUMN     "societe" TEXT,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_numero_key" ON "Reservation"("numero");

