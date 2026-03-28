import { put, del } from "@vercel/blob";
import type { IStorageProvider, StorageUploadOptions, UploadResult } from "./storage-provider";
import { env } from "@/env.mjs";

export const VercelBlobService: IStorageProvider = {
    /**
     * Uploads a file to Vercel Blob storage
     */
    async uploadFile(options: StorageUploadOptions): Promise<UploadResult> {
        const { file, type } = options;

        if (!file || !file.data) {
            throw new Error("No file data provided");
        }

        // Vercel Blob uses path-like names for organization
        const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
        const blobPath = `${env.UPLOAD_FOLDER_PREFIX}/${type}/${filename}`;

        try {
            const blob = await put(blobPath, file.data, {
                access: "public", 
                contentType: file.mimetype,
                token: env.BLOB_READ_WRITE_TOKEN,
            });

            return {
                url: blob.url,
                storageKey: blob.url,
                storageBackend: "vercel",
                originalFilename: file.name,
                contentType: file.mimetype,
                fileSize: file.size,
                metadata: {
                    pathname: blob.pathname,
                    downloadUrl: blob.downloadUrl,
                }
            };
        } catch (error: any) {
            console.error("Vercel Blob upload error:", error);
            throw new Error(`Vercel Blob upload failed: ${error.message}`);
        }
    },

    /**
     * Deletes a file from Vercel Blob storage
     */
    async deleteFile(url: string): Promise<boolean> {
        if (!url) {
            throw new Error("No URL provided for deletion");
        }

        try {
            await del(url, {
                token: env.BLOB_READ_WRITE_TOKEN,
            });
            return true;
        } catch (error: any) {
            console.error("Vercel Blob delete error:", error);
            throw new Error(`Vercel Blob deletion failed: ${error.message}`);
        }
    }
};