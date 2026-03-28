import React from "react";
import { Button } from "@/components/ui/button";

interface BaseButtonProps extends React.ComponentProps<typeof Button> {
  primary?: boolean;
  secondary?: boolean;
  small?: boolean;
  large?: boolean;
  huge?: boolean;
}

export default function BaseButton({
  primary = false,
  secondary = false,
  small = false,
  large = false,
  huge = false,
  type = "button", // Defaulting to button just like your Vue template
  children,
  ...props
}: BaseButtonProps) {
  
  // Replicating your exact Vue ternary logic for the variant
  const buttonVariant = primary 
    ? "default" 
    : secondary 
      ? "secondary" 
      : "outline";

  // Replicating your exact Vue ternary logic for the size
  const buttonSize = small 
    ? "sm" 
    : (large || huge) 
      ? "lg" 
      : undefined;

  return (
    <Button
      type={type}
      variant={buttonVariant}
      size={buttonSize}
      {...props}
    >
      {/* <slot /> becomes children in React */}
      {children}
    </Button>
  );
}