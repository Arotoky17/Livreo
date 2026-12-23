BEGIN;

ALTER TABLE "livraisons" ADD COLUMN "scheduledAt" TIMESTAMP(3), ADD COLUMN "returnedAt" TIMESTAMP(3);
CREATE TABLE "preuves_livraison" (
  "deliveryId" TEXT PRIMARY KEY REFERENCES "livraisons"("id") ON UPDATE CASCADE,
  "recipient" TEXT NOT NULL,
  "photo" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "reglements" (
  "id" TEXT PRIMARY KEY,
  "deliveryId" TEXT NOT NULL REFERENCES "livraisons"("id") ON UPDATE CASCADE,
  "adminId" TEXT NOT NULL REFERENCES "utilisateurs"("id") ON UPDATE CASCADE,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('CASH','PAYOUT')),
  "amount" DECIMAL(20,2) NOT NULL CHECK ("amount" > 0),
  "reference" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("deliveryId","kind")
);
ALTER TABLE "preuves_livraison" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reglements" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "preuves_livraison", "reglements" FROM PUBLIC;
COMMIT;
