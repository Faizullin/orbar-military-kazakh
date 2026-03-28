// import { Button } from "@/components/ui/button";
// import { cn } from "@/lib/utils";
// import type { LucideIcon } from "lucide-react";
// import React from "react";

// interface ToolbarButtonProps extends React.ComponentProps<typeof Button> {
//   active?: boolean;
//   tooltip?: string;
//   icon?: LucideIcon | React.ComponentType<{ className?: string }>;
// }

// export function ToolbarButton({
//   active,
//   className,
//   size = "icon",
//   icon: Icon,
//   children,
//   ...props
// }: ToolbarButtonProps) {
//   return (
//     <Button
//       variant={active ? "default" : "ghost"}
//       size={size}
//       className={cn(
//         "h-10 w-10 p-2",
//         active && "bg-primary text-primary-foreground hover:bg-primary/90",
//         !active && "hover:bg-accent hover:text-accent-foreground",
//         className
//       )}
//       {...props}
//     >
//       {Icon ? <Icon className="h-5 w-5" /> : children}
//     </Button>
//   );
// }

import React from "react";

interface ToolbarButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  start?: boolean;
  end?: boolean;
  top?: boolean;
  bottom?: boolean;
  active?: boolean;
  tooltip?: string;
}

export default function ToolbarButton({
  start = false,
  end = false,
  top = false,
  bottom = false,
  active = false,
  className = "",
  children,
  tooltip,
  ...props
}: ToolbarButtonProps) {
  // Base static classes translated directly from Vue
  const baseClasses =
    "border-input focus-visible:border-ring focus-visible:ring-ring/50 disabled:text-muted-foreground relative inline-flex items-center border px-3 py-2 text-sm font-medium transition-all outline-none focus:z-10 focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 sm:px-2";

  // Dynamic conditional classes (Equivalent to Vue's :class array)
  const dynamicClasses = [
    start ? "rounded-l-md" : "",
    end ? "rounded-r-md" : "",
    top ? "rounded-t-md" : "",
    bottom ? "rounded-b-md" : "",
    active
      ? "bg-army2 text-primary-foreground hover:bg-army2/90"
      : "bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
    className, // Allow custom classes passed from parent to be appended
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={props.type || "button"}
      className={`${baseClasses} ${dynamicClasses}`}
      title={tooltip}
      {...props}
    >
      {children}
    </button>
  );
}
