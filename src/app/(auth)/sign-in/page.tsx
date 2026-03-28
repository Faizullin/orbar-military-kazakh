"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Field,
    FieldContent,
    FieldLabel,
    FieldError,
    FieldGroup,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const signInSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

type SignInValues = z.infer<typeof signInSchema>;

import { handleFormError } from "@/lib/error";
import { toast } from "sonner";

import { useMutation } from "@tanstack/react-query";

export default function SignInPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

    const form = useForm<SignInValues>({
        resolver: zodResolver(signInSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = form;

    const authMutation = useMutation({
        mutationFn: async (values: SignInValues) => {
            const res = await signIn.email({
                email: values.email,
                password: values.password,
            });
            if (res.error) throw res.error;
            return res.data;
        },
        onSuccess: () => {
            router.push(callbackUrl);
            router.refresh();
        },
        onError: (err) => {
            handleFormError(err, form, {
                toast: (opts) => toast.error(opts.title, { description: opts.description })
            });
        }
    });

    function onSubmit(values: SignInValues) {
        authMutation.mutate(values);
    }

    const isLoading = authMutation.isPending;

    return (
        <main className="min-h-screen flex items-center justify-center bg-background p-6">
            <Card className="w-full max-w-md border-primary/10 shadow-highlight bg-card/50 backdrop-blur-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold tracking-tight">Sign In</CardTitle>
                    <CardDescription>
                        Enter your credentials to access your account.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {errors.root && (
                        <div className="mb-4 text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-md">
                            {errors.root.message}
                        </div>
                    )}
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <FieldGroup>
                            <Field>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="admin@example.com"
                                        autoComplete="email"
                                        disabled={isLoading}
                                        {...register("email")}
                                    />
                                    <FieldError errors={[errors.email]} />
                                </FieldContent>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="password">Password</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        disabled={isLoading}
                                        {...register("password")}
                                    />
                                    <FieldError errors={[errors.password]} />
                                </FieldContent>
                            </Field>
                        </FieldGroup>

                        <Button 
                            type="submit" 
                            className="w-full shadow-highlight hover:shadow-highlight-hover transition-all" 
                            disabled={isLoading}
                        >
                            {isLoading ? "Signing In..." : "Sign In"}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                    <div className="text-sm text-center text-muted-foreground">
                        Don't have an account?{" "}
                        <Link href="/sign-up" className="text-primary hover:underline font-medium">
                            Sign Up
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </main>
    );
}