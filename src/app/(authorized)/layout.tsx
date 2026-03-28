import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { AuthRedirect } from "@/components/auth/auth-redirect";

export default async function AuthorizedLayout({ children }: { children: React.ReactNode }) {
    const session = await auth.api.getSession({
        headers: await headers()
    })

    if (!session) {
        return <AuthRedirect />;
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <Header user={session.user} showTrigger={true} />
                <div className="flex flex-1 flex-col">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}