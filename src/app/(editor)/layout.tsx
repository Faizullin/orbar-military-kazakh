import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { AuthRedirect } from "@/components/auth/auth-redirect";

/**
 * Editor layout — auth-protected but no app sidebar or header.
 * The scenario editor renders its own full-screen chrome.
 */
export default async function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return <AuthRedirect />;
  }

  return <>{children}</>;
}
