import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@shared/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-normal transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#F2F2F2] text-[#242424] hover:bg-[#E6E6E6]",
        secondary: "bg-[#F9F9F9] text-[#6B6B6B]",
        outline: "border border-[#E6E6E6] bg-white text-[#242424] hover:border-[#242424]",
        paper: "bg-white/80 text-[#242424] border border-[#E6E6E6]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
