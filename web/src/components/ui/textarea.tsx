import * as React from "react";
import { cn } from "@shared/utils/cn";

export function Textarea({
  className,
  ref,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      ref={ref}
      data-slot="textarea"
      className={cn(
        "flex min-h-[110px] w-full rounded-lg border border-[#E6E6E6] bg-white px-3.5 py-2.5 text-sm text-[#242424] transition-colors placeholder:text-[#999999] focus-visible:border-[#242424] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
