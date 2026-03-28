"use client"

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, User as UserIcon, Save } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/trpc/react";
import { handleFormError } from "@/lib/error";
import { 
  Field, 
  FieldContent, 
  FieldError, 
  FieldLabel,
  FieldGroup
} from "@/components/ui/field";

const profileSchema = z.object({
  name: z.string().min(1, "Name is required").max(50),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface User {
  id: string;
  name?: string | null;
  email: string;
}

export default function ProfileContent({ user }: { user: User }) {
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name || "",
    },
  });

  const updateProfile = api.user.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully");
      window.location.reload(); // Refresh to update user info throughout the app
    },
    onError: (err: any) => handleFormError(err, form, { 
      toast: (opts) => toast.error(opts.title, { description: opts.description }) 
    }),
  });

  const onSubmit = (values: ProfileFormValues) => {
    updateProfile.mutate(values);
  };

  return (
    <div className="p-8 max-w-2xl mx-auto w-full space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Profile Settings</h1>
        <p className="text-muted-foreground">Manage your personal information and how it appears in the platform.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-primary/10 p-2 rounded-lg">
              <UserIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your display name and email preferences.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Full Name</FieldLabel>
                <FieldContent>
                  <Input
                    id="name"
                    {...form.register("name")}
                    placeholder="Enter your full name"
                    className="max-w-md"
                  />
                  <FieldError errors={[form.formState.errors.name]} />
                </FieldContent>
              </Field>

              <Field>
                <FieldLabel className="text-muted-foreground">Email Address</FieldLabel>
                <FieldContent>
                  <Input
                    value={user.email}
                    disabled
                    className="max-w-md bg-muted/50 cursor-not-allowed opacity-70"
                  />
                  <p className="text-xs text-muted-foreground italic">Email changes are currently disabled for security reasons.</p>
                </FieldContent>
              </Field>
            </FieldGroup>

            <div className="pt-4 border-t border-border flex justify-end">
              <Button 
                type="submit" 
                className="gap-2 shadow-lg shadow-primary/20"
                disabled={updateProfile.isPending || !form.formState.isDirty}
              >
                {updateProfile.isPending ? "Saving..." : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
           <CardTitle className="text-destructive">Danger Zone</CardTitle>
           <CardDescription>Actions that cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
           <Button variant="outline" className="text-destructive hover:bg-destructive hover:text-destructive-foreground border-destructive/30" disabled>
              Delete Account
           </Button>
        </CardContent>
      </Card>
    </div>
  );
}
