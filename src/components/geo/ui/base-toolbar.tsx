import { cn } from "@/lib/utils";
import React from "react";

interface ToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function VerticalToolbar({ className, children, ...props }: ToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 overflow-hidden rounded-md border bg-card p-1 shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function BaseToolbar({ className, children, ...props }: ToolbarProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-0.5 overflow-hidden rounded-md border bg-card p-1 shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
