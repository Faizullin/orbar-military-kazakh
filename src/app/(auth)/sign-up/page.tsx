"use client";

import { Button } from "@/components/ui/button";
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
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { handleFormError } from "@/lib/error";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

const signUpSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

type SignUpValues = z.infer<typeof signUpSchema>;


export default function SignUpPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

    const form = useForm<SignUpValues>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
        },
    });

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = form;

    const authMutation = useMutation({
        mutationFn: async (values: SignUpValues) => {
            const res = await signUp.email({
                name: values.name,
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

    function onSubmit(values: SignUpValues) {
        authMutation.mutate(values);
    }

    const isLoading = authMutation.isPending;

    return (
        <main className="min-h-screen flex items-center justify-center bg-background p-6">
            <Card className="w-full max-w-md border-primary/10 shadow-highlight bg-card/50 backdrop-blur-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold tracking-tight">Create an account</CardTitle>
                    <CardDescription>
                        Enter your information to get started.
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
                                <FieldLabel htmlFor="name">Full Name</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="name"
                                        placeholder="John Doe"
                                        autoComplete="name"
                                        disabled={isLoading}
                                        {...register("name")}
                                    />
                                    <FieldError errors={[errors.name]} />
                                </FieldContent>
                            </Field>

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
                                        autoComplete="new-password"
                                        disabled={isLoading}
                                        {...register("password")}
                                    />
                                    <FieldError errors={[errors.password]} />
                                </FieldContent>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        placeholder="••••••••"
                                        autoComplete="new-password"
                                        disabled={isLoading}
                                        {...register("confirmPassword")}
                                    />
                                    <FieldError errors={[errors.confirmPassword]} />
                                </FieldContent>
                            </Field>
                        </FieldGroup>

                        <Button
                            type="submit"
                            className="w-full shadow-highlight hover:shadow-highlight-hover transition-all"
                            disabled={isLoading}
                        >
                            {isLoading ? "Creating Account..." : "Create Account"}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                    <div className="text-sm text-center text-muted-foreground">
                        Already have an account?{" "}
                        <Link href="/sign-in" className="text-primary hover:underline font-medium">
                            Sign In
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </main>
    );
}
