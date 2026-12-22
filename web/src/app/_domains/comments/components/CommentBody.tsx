"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@shared/utils/cn";

const MENTION_REGEX = /@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g;

export function CommentBody({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const nodes = React.useMemo(() => {
    const out: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    const regex = new RegExp(MENTION_REGEX.source, "g");

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out.push(text.slice(lastIndex, match.index));
      }
      const display = match[1];
      const slug = match[2];
      out.push(
        <Link
          key={`${slug}-${match.index}`}
          href={`/users/${slug}`}
          className="inline-block rounded bg-[#1A8917]/10 px-1 font-medium text-[#1A8917] transition-colors hover:bg-[#1A8917]/15 hover:underline underline-offset-2"
        >
          @{display}
        </Link>
      );
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      out.push(text.slice(lastIndex));
    }
    return out;
  }, [text]);

  return (
    <p
      className={cn(
        "text-[15px] leading-[1.65] text-[#242424] whitespace-pre-line break-words",
        className
      )}
    >
      {nodes}
    </p>
  );
}
