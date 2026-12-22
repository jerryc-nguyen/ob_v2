import { cn } from "@shared/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-[#F2F2F2]", className)}
    />
  );
}
