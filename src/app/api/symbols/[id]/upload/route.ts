import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import { getStorageProvider } from "@/lib/storage/storage-provider";
import { z } from "zod";
import crypto from "node:crypto";
import { AttachmentType } from "@/generated/prisma/enums";

/**
 * Zod schema for validating the upload action
 */
const uploadSchema = z.object({
  action: z.enum(["thumbnail", "attachment"]),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 1. Check Authentication
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Parse FormData
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const actionString = formData.get("action") as string | null;

  if (!file || !actionString) {
    return NextResponse.json({ error: "Missing file or action field" }, { status: 400 });
  }

  // 3. Validate Action using Zod
  const validation = uploadSchema.safeParse({ action: actionString });
  if (!validation.success) {
    return NextResponse.json({ error: "Invalid action. Must be 'thumbnail' or 'attachment'" }, { status: 400 });
  }
  const { action } = validation.data;

  // 4. Retrieve Symbol and Check Access
  // In this context, we check if the symbol exists. 
  // Custom access logic can be added here if symbols have owners.
  const symbol = await prisma.topographicSymbol.findUnique({
    where: { id },
  });

  if (!symbol) {
    return NextResponse.json({ error: "Topographic Symbol not found" }, { status: 404 });
  }

  // 5. Prepare File for Storage
  const buffer = Buffer.from(await file.arrayBuffer());
  const checksum = crypto.createHash("md5").update(buffer).digest("hex");
  const storage = getStorageProvider();

  try {
    // 6. Upload to Storage Backend (Cloudinary or Vercel Blob)
    const uploadResult = await storage.uploadFile({
      file: {
        name: file.name,
        mimetype: file.type,
        size: file.size,
        data: buffer,
      },
      userId: session.user.id,
      type: action === "thumbnail" ? "thumbnails" : "attachments",
    });

    // 7. Determine Attachment Type enum for Prisma
    let attachmentType: AttachmentType = AttachmentType.OTHER;
    if (file.type.startsWith("image/")) attachmentType = AttachmentType.IMAGE;
    else if (file.type.startsWith("video/")) attachmentType = AttachmentType.VIDEO;
    else if (file.type.startsWith("audio/")) attachmentType = AttachmentType.AUDIO;
    else if (file.type === "application/pdf") attachmentType = AttachmentType.DOCUMENT;

    // 8. Transaction: Create Attachment record and Link it to the Symbol
    const { updatedSymbol, oldAttachment } = await prisma.$transaction(async (tx) => {
      // Find current state for cleanup
      const currentSymbol = await tx.topographicSymbol.findUnique({
        where: { id },
        include: { attachment: true, thumbnail: true }
      });

      const oldAttachment = action === "thumbnail" ? currentSymbol?.thumbnail : currentSymbol?.attachment;

      // Create the new Attachment record
      const attachment = await tx.attachment.create({
        data: {
          originalFilename: file.name,
          storageKey: uploadResult.storageKey,
          storageBackend: uploadResult.storageBackend,
          contentType: file.type,
          fileSize: BigInt(file.size), // Handle BigInt as required by schema
          checksum,
          attachmentType,
          url: uploadResult.url,
          uploadedById: session.user.id,
          title: file.name,
        },
      });

      // Update the Symbol with the new attachment relationship
      const updateData = action === "thumbnail"
        ? { thumbnailId: attachment.id }
        : { attachmentId: attachment.id };

      const updatedSymbol = await tx.topographicSymbol.update({
        where: { id },
        data: updateData,
        include: {
          attachment: true,
          thumbnail: true,
        },
      });

      return { updatedSymbol, oldAttachment };
    });

    // 9. Cleanup old physical file and database record
    if (oldAttachment) {
        try {
            await storage.deleteFile(oldAttachment.storageKey);
            await prisma.attachment.delete({ where: { id: oldAttachment.id } });
        } catch (e) {
            console.error(`Failed to cleanup old ${action} for symbol ${id}:`, e);
        }
    }

    // 10. Return JSON Response (handling BigInt serialization)
    return NextResponse.json({
      success: true,
      symbol: JSON.parse(
        JSON.stringify(updatedSymbol, (key, value) =>
          typeof value === "bigint" ? value.toString() : value
        )
      ),
    });
  } catch (error: any) {
    console.error("Symbol upload error:", error);
    return NextResponse.json(
      { error: "Upload failed", message: error.message },
      { status: 500 }
    );
  }
}
