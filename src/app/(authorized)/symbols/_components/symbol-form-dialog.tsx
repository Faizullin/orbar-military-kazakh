"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type DialogControl } from "@/hooks/use-dialog-control";
import { api } from "@/trpc/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  renderType: z.enum(["FILE", "EDITOR"]),
});

type SymbolFormData = z.infer<typeof formSchema>;

export interface SymbolFormDialogProps {
  control: DialogControl<{ id?: string } & Partial<SymbolFormData> | void>;
}

import { handleFormError } from "@/lib/error";
import { toast } from "sonner";

export function SymbolFormDialog({ control }: SymbolFormDialogProps) {
  const utils = api.useUtils();
  
  const form = useForm<SymbolFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      renderType: "EDITOR",
    },
  });

  const {
    register,
    handleSubmit,
    control: formControl,
    reset,
    formState: { errors },
    setError,
  } = form;

  const createMutation = api.topographicSymbol.create.useMutation({
    onSuccess: (data) => {
      utils.topographicSymbol.list.invalidate();
      control.close();
      reset();
      // Redirect to detail page in new tab
      if (data?.id) {
        window.open(`/symbols/${data.id}`, "_blank");
      }
    },
    onError: (err) => handleFormError(err, form, { toast: (opts) => toast.error(opts.title, { description: opts.description }) }),
  });

  const updateMutation = api.topographicSymbol.update.useMutation({
    onSuccess: () => {
      utils.topographicSymbol.list.invalidate();
      control.close();
      reset();
    },
    onError: (err) => handleFormError(err, form, { toast: (opts) => toast.error(opts.title, { description: opts.description }) }),
  });

  // Sync form with control data when editing
  useEffect(() => {
    if (control.data && typeof control.data === "object") {
      reset({
        name: control.data.name ?? "",
        renderType: control.data.renderType ?? "EDITOR",
      });
    } else if (!control.isOpen) {
      reset({
        name: "",
        renderType: "EDITOR",
      });
    }
  }, [control.data, control.isOpen, reset]);

  const onSubmit = (values: SymbolFormData) => {
    if (control.data && typeof control.data === "object" && control.data.id) {
      updateMutation.mutate({ id: control.data.id, ...values });
    } else {
      createMutation.mutate(values);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isEdit = !!(control.data && control.data.id);

  return (
    <Dialog open={control.isOpen} onOpenChange={(open) => !open && control.close()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Symbol" : "Add New Symbol"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details for this topographic symbol."
              : "Fill in the details to create a new topographic symbol."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-md">
              {errors.root.message}
            </div>
          )}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <FieldContent>
                <Input id="name" placeholder="e.g. Infantry Unit" {...register("name")} />
                <FieldError errors={[errors.name]} />
              </FieldContent>
            </Field>

            <Field>
              <FieldLabel>Render Type</FieldLabel>
              <FieldContent>
                <Controller
                  control={formControl}
                  name="renderType"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a render type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EDITOR">Editor (Customizable)</SelectItem>
                        <SelectItem value="FILE">File (Static Image)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.renderType]} />
              </FieldContent>
            </Field>
          </FieldGroup>

          <DialogFooter className="pt-4">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Update Symbol" : "Create Symbol"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
