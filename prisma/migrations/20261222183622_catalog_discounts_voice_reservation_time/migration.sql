-- AlterTable
ALTER TABLE "DiscountCode" ADD COLUMN "expiresAt" DATETIME;
ALTER TABLE "DiscountCode" ADD COLUMN "maxUses" INTEGER;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN "eventTime" TEXT;

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortDescription" TEXT,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "installmentInfo" TEXT,
    "modelId" TEXT,
    "colorName" TEXT,
    "colorHex" TEXT,
    "stockCount" INTEGER NOT NULL DEFAULT 1,
    "featuredImageUrl" TEXT,
    "videoUrl" TEXT,
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "categoryId" TEXT,
    "badgeText" TEXT,
    "badgeBgColor" TEXT,
    "badgeTextColor" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ProductModel" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("colorHex", "colorName", "createdAt", "description", "featuredImageUrl", "id", "installmentInfo", "isActive", "metaDescription", "metaTitle", "modelId", "name", "order", "price", "shortDescription", "slug", "stockCount", "updatedAt", "videoUrl") SELECT "colorHex", "colorName", "createdAt", "description", "featuredImageUrl", "id", "installmentInfo", "isActive", "metaDescription", "metaTitle", "modelId", "name", "order", "price", "shortDescription", "slug", "stockCount", "updatedAt", "videoUrl" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE INDEX "Product_modelId_idx" ON "Product"("modelId");
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");
CREATE TABLE "new_VoiceDelivery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reservationId" TEXT,
    "customerName" TEXT,
    "accessToken" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "driveUrl" TEXT,
    "message" TEXT,
    "photoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VoiceDelivery_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_VoiceDelivery" ("accessToken", "createdAt", "driveUrl", "id", "isActive", "message", "passwordHash", "photoUrl", "reservationId", "updatedAt") SELECT "accessToken", "createdAt", "driveUrl", "id", "isActive", "message", "passwordHash", "photoUrl", "reservationId", "updatedAt" FROM "VoiceDelivery";
DROP TABLE "VoiceDelivery";
ALTER TABLE "new_VoiceDelivery" RENAME TO "VoiceDelivery";
CREATE UNIQUE INDEX "VoiceDelivery_reservationId_key" ON "VoiceDelivery"("reservationId");
CREATE UNIQUE INDEX "VoiceDelivery_accessToken_key" ON "VoiceDelivery"("accessToken");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_slug_key" ON "ProductCategory"("slug");
