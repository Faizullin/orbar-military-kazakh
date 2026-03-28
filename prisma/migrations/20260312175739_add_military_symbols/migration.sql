-- CreateEnum
CREATE TYPE "RenderType" AS ENUM ('FILE', 'EDITOR');

-- CreateEnum
CREATE TYPE "AttachmentEntity" AS ENUM ('TOPOGRAPHIC_SYMBOL');

-- CreateEnum
CREATE TYPE "AttachmentType" AS ENUM ('DOCUMENT', 'IMAGE', 'VIDEO', 'AUDIO', 'OTHER');

-- CreateTable
CREATE TABLE "topographic_symbols" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "renderType" "RenderType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "attachmentId" TEXT,
    "thumbnailId" TEXT,

    CONSTRAINT "topographic_symbols_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" TEXT NOT NULL,
    "originalFilename" VARCHAR(255) NOT NULL,
    "storageKey" VARCHAR(500) NOT NULL,
    "storageBackend" VARCHAR(20) NOT NULL DEFAULT 'cloudinary',
    "contentType" VARCHAR(100) NOT NULL,
    "fileSize" BIGINT NOT NULL,
    "checksum" VARCHAR(32) NOT NULL,
    "attachmentType" "AttachmentType" NOT NULL DEFAULT 'DOCUMENT',
    "title" VARCHAR(255),
    "url" VARCHAR(500),
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uploadedById" TEXT NOT NULL,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "topographic_symbols_attachmentId_key" ON "topographic_symbols"("attachmentId");

-- CreateIndex
CREATE UNIQUE INDEX "topographic_symbols_thumbnailId_key" ON "topographic_symbols"("thumbnailId");

-- CreateIndex
CREATE UNIQUE INDEX "attachments_storageKey_key" ON "attachments"("storageKey");

-- CreateIndex
CREATE INDEX "attachments_uploadedById_idx" ON "attachments"("uploadedById");

-- AddForeignKey
ALTER TABLE "topographic_symbols" ADD CONSTRAINT "topographic_symbols_attachmentId_fkey" FOREIGN KEY ("attachmentId") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topographic_symbols" ADD CONSTRAINT "topographic_symbols_thumbnailId_fkey" FOREIGN KEY ("thumbnailId") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
