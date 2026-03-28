import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Sign In",
    description: "Access your Military Mapper account.",
};

export default function SignInLayout({ children }: { children: React.ReactNode }) {
    return children;
}
