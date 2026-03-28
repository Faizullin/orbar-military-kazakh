import { api } from "@/trpc/server";
import { SymbolEditor } from "./_components/symbol-editor";
import { SymbolDetailView } from "./_components/symbol-detail-view";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { TRPCError } from "@trpc/server";
import { headers } from "next/headers";

export default async function SymbolDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    try {
        const symbol = await prisma.topographicSymbol.findUnique({
            where: { id, },
            include: {
                thumbnail: true,
                attachment: true,
            },
        });
        
        if (!symbol) {
            notFound();
        }

        if (symbol.userId !== session?.user.id) {
            throw new Error("Symbol not found or unauthorized access");
        }

        return (
            <div className="h-[calc(100vh-4rem)] flex flex-col">
                <div className="flex-1 overflow-hidden">
                    {symbol.renderType === "EDITOR" ? (
                        <SymbolEditor symbolId={id} initialData={symbol.code || undefined} />
                    ) : (
                        <SymbolDetailView symbol={symbol} />
                    )}
                </div>
            </div>
        );
    } catch (error) {
        // If the error message indicates unauthorized or not found, show 404
        // (getById throws NOT_FOUND for both missing and unauthorized)
        notFound();
    }
}