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
          "flex aspect-[2/3] w-full flex-col items-center justify-center rounded-sm border border-[#E6E6E6] bg-[#F7F4ED] p-3 text-center",
          className
        )}
      >
        <BookOpen className="mb-2 h-6 w-6 text-[#6B6B6B]" strokeWidth={1.5} />
        <span className="line-clamp-3 font-serif text-xs font-semibold leading-snug text-[#242424]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      className={cn(
        "aspect-[2/3] w-full rounded-sm object-cover bg-[#F7F4ED] ring-1 ring-black/5",
        className
      )}
    />
  );
}
