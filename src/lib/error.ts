import { TRPCClientError } from "@trpc/client";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

// ---------------------------------------------------------------------------
// Shared options
// ---------------------------------------------------------------------------

export interface ToastFn {
    (opts: { title: string; description?: string; variant?: "default" | "destructive" }): void;
}

export interface ErrorHandlerOptions {
    /** Whether to call `toast` on error. Default: true */
    showToast?: boolean;
    /** Toast function to call — wire in sonner, shadcn toast, etc. */
    toast?: ToastFn;
}

export interface FormErrorHandlerOptions<TFieldValues extends FieldValues>
    extends ErrorHandlerOptions {
    /**
     * Map backend field names → form field paths when they differ.
     * e.g. { email_address: "email" }
     */
    fieldMap?: Partial<Record<string, Path<TFieldValues>>>;
    /**
     * Whether to call toast when only field-level errors are present
     * (the errors are already shown inline). Default: false.
     */
    showToastOnFieldErrors?: boolean;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type ZodFlatError = {
    fieldErrors?: Record<string, string[] | undefined>;
    formErrors?: string[];
};

function extractMessage(error: unknown): string {
    if (error instanceof TRPCClientError) return error.message;
    if (error instanceof Error) return error.message;
    // Better-auth error object
    if (typeof error === "object" && error !== null && "message" in error) {
        return (error as { message: string }).message;
    }
    if (typeof error === "string") return error;
    return "An unexpected error occurred";
}

// ---------------------------------------------------------------------------
// handleError
// ---------------------------------------------------------------------------

/**
 * General-purpose error handler.
 *
 * @returns The resolved human-readable message.
 *
 * @example
 * catch (err) {
 *   handleError(err, { showToast: true, toast });
 * }
 */
export function handleError(error: unknown, options: ErrorHandlerOptions = {}): string {
    const { showToast = true, toast } = options;

    const message = extractMessage(error);

    if (showToast && toast) {
        toast({ title: "Error", description: message, variant: "destructive" });
    }

    return message;
}

// ---------------------------------------------------------------------------
// handleFormError
// ---------------------------------------------------------------------------

/**
 * Maps backend errors onto a react-hook-form instance.
 *
 * Handles three forms of backend error:
 *   1. Zod field-level errors  (e.g. `{ name: ["too short"] }`)
 *      → calls `form.setError(field, { message })` for each field
 *   2. Zod form-level errors   (e.g. `["at least one item required"]`)
 *      → calls `form.setError("root", { message })`
 *   3. General tRPC / server message (no Zod detail)
 *      → calls `form.setError("root", { message })`
 *
 * After calling this, render `{errors.root?.message}` for form-level errors
 * and `{errors.<field>?.message}` for field errors as usual.
 *
 * @returns The resolved human-readable message.
 *
 * @example
 * const form = useForm<FormValues>();
 *
 * const mutation = api.topographicSymbol.create.useMutation({
 *   onError: (err) =>
 *     handleFormError(err, form, {
 *       showToast: false,
 *       fieldMap: { renderType: "type" },
 *     }),
 * });
 */
export function handleFormError<TFieldValues extends FieldValues>(
    error: unknown,
    form: UseFormReturn<TFieldValues>,
    options: FormErrorHandlerOptions<TFieldValues> = {},
): string {
    const {
        showToast = false,
        showToastOnFieldErrors = false,
        toast,
        fieldMap = {},
    } = options;

    const message = extractMessage(error);
    let hasFieldErrors = false;

    if (error instanceof TRPCClientError) {
        const trpcError = error as TRPCClientError<never>;
        const zodError = (trpcError.data as { zodError?: ZodFlatError } | undefined)?.zodError;

        // Form 1 — Zod field-level errors
        if (zodError?.fieldErrors) {
            for (const [backendField, messages] of Object.entries(zodError.fieldErrors)) {
                const msg = messages?.[0];
                if (!msg) continue;

                const formField = (fieldMap[backendField] ?? backendField) as Path<TFieldValues>;
                form.setError(formField, { type: "server", message: msg });
                hasFieldErrors = true;
            }
        }

        // Form 2 — Zod form-level errors
        if (zodError?.formErrors?.length) {
            form.setError("root" as Path<TFieldValues>, {
                type: "server",
                message: zodError.formErrors[0],
            });
            hasFieldErrors = true;
        }

        // Form 3 — General tRPC message (no Zod breakdown)
        if (!hasFieldErrors) {
            form.setError("root" as Path<TFieldValues>, {
                type: "server",
                message: trpcError.message,
            });
        }
    } else {
        // Non-tRPC error — set as root
        form.setError("root" as Path<TFieldValues>, {
            type: "server",
            message,
        });
    }

    const shouldToast = showToast && (!hasFieldErrors || showToastOnFieldErrors);
    if (shouldToast && toast) {
        toast({ title: "Error", description: message, variant: "destructive" });
    }

    return message;
}
