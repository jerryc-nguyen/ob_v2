"use client";

import * as React from "react";
import { BookOpen } from "lucide-react";
import { cn } from "@common/utils/cn";

export function BookCoverImage({
  src,
  title,
  className,
}: {
  src?: string | null;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex aspect-[2/3] w-full flex-col items-center justify-center rounded-lg bg-gradient-to-br from-emerald-50 to-teal-100 p-3 text-center border border-emerald-200/60",
          className
        )}
      >
        <BookOpen className="mb-2 h-7 w-7 text-emerald-600" />
        <span className="line-clamp-3 text-xs font-semibold text-emerald-900">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      className={cn("aspect-[2/3] w-full rounded-lg object-cover bg-slate-100", className)}
    />
  );
}
