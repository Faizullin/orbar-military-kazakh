import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { ListInputSchema } from "@/server/api/schemas";
import { TopographicSymbolFindManyArgs } from "@/generated/prisma/models";
import { getStorageProvider } from "@/lib/storage/storage-provider";
import { Attachment } from "@/generated/prisma";

const symbolCreateSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    code: z.string().optional(),
    renderType: z.enum(["FILE", "EDITOR"]),
});

const symbolUpdateSchema = z.object({
    id: z.string(),
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    code: z.string().optional(),
    renderType: z.enum(["FILE", "EDITOR"]).optional(),
});

export const topographicSymbolRouter = createTRPCRouter({
    list: protectedProcedure
        .input(ListInputSchema)
        .query(async ({ ctx, input }) => {
            const { search, pagination, orderBy, filter } = input;

            const where: TopographicSymbolFindManyArgs["where"] = {
                ...filter,
                userId: ctx.session.user.id,
            };

            if (search?.q) {
                where.OR = [
                    { name: { contains: search.q, mode: "insensitive" } },
                    { code: { contains: search.q, mode: "insensitive" } },
                ];
            }

            const [symbols, total] = await Promise.all([
                ctx.db.topographicSymbol.findMany({
                    where,
                    include: {
                        thumbnail: true,
                        attachment: true,
                    },
                    orderBy: orderBy ? { [orderBy.field]: orderBy.direction } : { createdAt: "desc" },
                    skip: pagination?.skip,
                    take: pagination?.take,
                }),
                ctx.db.topographicSymbol.count({ where }),
            ]);

            return {
                items: symbols,
                total,
            };
        }),

    getById: protectedProcedure
        .input(z.object({ id: z.string() }))
        .query(async ({ ctx, input }) => {
            const symbol = await ctx.db.topographicSymbol.findUnique({
                where: { id: input.id },
                include: {
                    thumbnail: true,
                    attachment: true,
                },
            });

            if (!symbol || symbol.userId !== ctx.session.user.id) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Symbol not found or unauthorized access",
                });
            }

            return symbol;
        }),

    create: protectedProcedure
        .input(symbolCreateSchema)
        .mutation(async ({ ctx, input }) => {
            return ctx.db.topographicSymbol.create({
                data: {
                    ...input,
                    userId: ctx.session.user.id,
                    description: input.description ?? "",
                    code: input.code ?? "",
                },
            });
        }),

    update: protectedProcedure
        .input(symbolUpdateSchema)
        .mutation(async ({ ctx, input }) => {
            const symbol = await ctx.db.topographicSymbol.findUnique({
                where: { id: input.id },
            });

            if (!symbol || symbol.userId !== ctx.session.user.id) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Symbol not found or unauthorized access",
                });
            }

            const { id, ...data } = input;

            return ctx.db.topographicSymbol.update({
                where: { id: input.id },
                data: data,
            });
        }),

    delete: protectedProcedure
        .input(z.object({ id: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const symbol = await ctx.db.topographicSymbol.findUnique({
                where: { id: input.id },
                include: {
                    thumbnail: true,
                    attachment: true,
                },
            });

            if (!symbol || symbol.userId !== ctx.session.user.id) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Symbol not found or unauthorized access",
                });
            }

            const storage = getStorageProvider();

            // Collect all attachments to delete after the main record is gone
            const attachments: Attachment[] = [];
            if (symbol.attachment) attachments.push(symbol.attachment);
            if (symbol.thumbnail) attachments.push(symbol.thumbnail);

            // 1. Delete the symbol record
            const deleted = await ctx.db.topographicSymbol.delete({
                where: { id: input.id },
            });

            // 2. Cleanup physical storage and attachment rows
            for (const att of attachments) {
                try {
                    await storage.deleteFile(att.storageKey);
                    await ctx.db.attachment.delete({ where: { id: att.id } });
                } catch (e) {
                    console.error(`Failed to cleanup attachment ${att.id}:`, e);
                }
            }

            return deleted;
        }),
});
