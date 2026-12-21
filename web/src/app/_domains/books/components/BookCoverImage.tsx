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
          "@container relative aspect-[2/3] w-full overflow-hidden rounded-sm border border-[#E6E6E6] bg-[#F7F4ED]",
          className
        )}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center p-1.5 text-center @[80px]:p-2 @[120px]:p-3">
          <BookOpen
            className="mb-1 h-4 w-4 shrink-0 text-[#6B6B6B] @[80px]:mb-1.5 @[80px]:h-5 @[80px]:w-5 @[120px]:mb-2 @[120px]:h-6 @[120px]:w-6"
            strokeWidth={1.5}
          />
          <span className="line-clamp-2 w-full break-words font-serif text-[9px] font-semibold leading-tight text-[#242424] @[80px]:line-clamp-3 @[80px]:text-[11px] @[80px]:leading-snug @[120px]:text-xs">
            {title}
          </span>
        </div>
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
