"use client";

import * as React from "react";
import { cn } from "@common/utils/cn";

export function Avatar({
  src,
  alt,
  fallback,
  className,
}: {
  src?: string | null;
  alt?: string;
  fallback: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700",
          className
        )}
      >
        {fallback.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || fallback}
      onError={() => setFailed(true)}
      className={cn("h-9 w-9 shrink-0 rounded-full object-cover", className)}
    />
  );
}
