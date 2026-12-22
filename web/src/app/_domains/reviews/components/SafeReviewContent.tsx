"use client";

import DOMPurify from "dompurify";
import { cn } from "@shared/utils/cn";

export function SafeReviewContent({ html, className }: { html: string; className?: string }) {
  const clean =
    typeof window !== "undefined"
      ? DOMPurify.sanitize(html, {
          ALLOWED_TAGS: ["p", "br", "strong", "em", "b", "i", "ul", "ol", "li", "blockquote", "a", "img"],
          ALLOWED_ATTR: ["href", "src", "alt", "target", "rel"],
        })
      : html.replace(/<[^>]*>/g, "");

  return (
    <div
      className={cn(
        "editorial-prose font-serif text-[16px] leading-[1.75] text-[#242424]/90 whitespace-pre-line break-words",
        className
      )}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
