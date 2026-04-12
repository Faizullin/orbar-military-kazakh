import { api } from "@/trpc/server";
import { SymbolNativeEditor } from "../_components/symbol-native-editor";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export default async function SymbolNativeDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    try {
        const symbol = await prisma.topographicSymbol.findUnique({
            where: { id },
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
                    <SymbolNativeEditor symbolId={id} initialData={symbol.code || undefined} />
                </div>
            </div>
        );
    } catch (error) {
        notFound();
    }
}
