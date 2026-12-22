import * as React from "react";
import { Slot as SlotPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@shared/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#1A8917] text-white hover:bg-[#156D12]",
        dark: "bg-[#191919] text-white hover:bg-black",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline: "border border-[#E6E6E6] bg-white text-[#242424] hover:border-[#242424]",
        secondary: "bg-[#F2F2F2] text-[#242424] hover:bg-[#E6E6E6]",
        ghost: "text-[#6B6B6B] hover:bg-[#F2F2F2] hover:text-[#242424]",
        link: "text-[#1A8917] underline-offset-4 hover:underline rounded-none px-0",
      },
      size: {
        default: "h-9 px-5 py-2",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-11 px-6 text-[15px]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ref,
  ...props
}: ButtonProps) {
  const Comp = asChild ? SlotPrimitive.Root : "button";
  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { buttonVariants };
