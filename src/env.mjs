import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
    server: {
        NODE_ENV: z.enum(["development", "test", "production"]),
        BETTER_AUTH_SECRET: z.string(),
        BETTER_AUTH_URL: z.url(),
        DATABASE_URL: z.string(),
        // Storage Providers
        STORAGE_PROVIDER: z.enum(["cloudinary", "vercel", "local"]),
        UPLOAD_FOLDER_PREFIX: z.string(),
        // Vercel Blob
        BLOB_READ_WRITE_TOKEN: z.string().optional(),
        // Cloudinary
        CLOUDINARY_CLOUD_NAME: z.string().optional(),
        CLOUDINARY_API_KEY: z.string().optional(),
        CLOUDINARY_API_SECRET: z.string().optional(),
        // AI
        GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
    },
    client: {
    },
    runtimeEnv: {
        NODE_ENV: process.env.NODE_ENV,
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
        BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
        DATABASE_URL: process.env.DATABASE_URL,
        STORAGE_PROVIDER: process.env.STORAGE_PROVIDER,
        UPLOAD_FOLDER_PREFIX: process.env.UPLOAD_FOLDER_PREFIX,
        BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
        CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
        CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
        CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
        GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    },
});
