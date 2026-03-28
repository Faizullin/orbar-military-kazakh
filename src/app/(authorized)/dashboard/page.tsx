import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import DashboardContent from "./DashboardContent";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Dashboard | Military Mapper",
    description: "Manage your tactical scenarios and operational planning data.",
};

export default async function DashboardPage() {
    const session = await auth.api.getSession({
        headers: await headers()
    });

    return <DashboardContent user={session!.user} />;
}