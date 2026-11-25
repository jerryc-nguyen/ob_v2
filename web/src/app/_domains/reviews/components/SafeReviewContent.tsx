"use client";

import DOMPurify from "dompurify";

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
      className={className || "prose prose-sm max-w-none text-slate-700 whitespace-pre-line"}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
