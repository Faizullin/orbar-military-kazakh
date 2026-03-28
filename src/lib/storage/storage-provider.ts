import { env } from "@/env.mjs";
import { CloudinaryService } from "./cloudinary";
import { VercelBlobService } from "./vercel-blob";

export interface StorageFile {
    name: string;
    data: Buffer;
    mimetype: string;
    size: number;
}

/**
 * Options for uploading a file to storage
 */
export interface StorageUploadOptions {
    file: StorageFile;
    userId: string;
    type: string;
    caption?: string;
    access?: string;
    entityType?: string;
    entityId?: string;
    adapter?: string;
}

/**
 * Result of a successful upload
 */
export interface UploadResult {
    url: string;
    storageKey: string;
    storageBackend: string;
    originalFilename: string;
    contentType: string;
    fileSize: number;
    metadata?: any;
}

/**
 * Storage provider interface that all providers must implement
 */
export interface IStorageProvider {
    uploadFile(options: StorageUploadOptions): Promise<UploadResult>;
    deleteFile(storageKey: string): Promise<boolean>;
}

export type StorageProviderType = "cloudinary" | "vercel" | "local";

/**
 * Get storage provider instance based on provider name
 * Synchronous factory using static imports
 */
export function getStorageProvider(providerName?: StorageProviderType): IStorageProvider {
    const provider = (providerName || (env.STORAGE_PROVIDER as StorageProviderType) || "vercel");

    switch (provider) {
        case "cloudinary":
            return CloudinaryService;
        case "vercel":
            return VercelBlobService;
        default:
            throw new Error(`Unknown storage provider: ${provider}`);
    }
}