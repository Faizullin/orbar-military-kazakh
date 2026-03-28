"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

export function AuthRedirect() {
    const pathname = usePathname();
    const { data: session, isPending } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (!isPending && !session) {
            router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname)}`);
        }
    }, [session, isPending, pathname, router]);

    return null;
}
