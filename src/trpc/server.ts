import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { createCaller } from "@/server/api/root";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

const createContext = cache(async () => {
    const heads = new Headers(await headers());
    heads.set("x-trpc-source", "rsc");
    const session = await auth.api.getSession({ headers: heads });
    return { session, db: prisma };
});

export const api = createCaller(createContext);
