"use client";

import * as React from "react";
import DOMPurify from "dompurify";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@shared/utils/cn";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "b",
  "i",
  "ul",
  "ol",
  "li",
  "blockquote",
  "h2",
  "h3",
  "h4",
  "a",
];

const ALLOWED_ATTR = ["href", "target", "rel"];

const HAS_HTML_TAG_RE = /<(p|div|br|ul|ol|li|blockquote|h[1-6]|strong|em|b|i|a)\b/i;

function extractPlainText(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function BookDescription({
  content,
  className,
  collapseThreshold = 320,
}: {
  content: string;
  className?: string;
  collapseThreshold?: number;
}) {
  const [expanded, setExpanded] = React.useState(false);

  const isHtml = React.useMemo(() => HAS_HTML_TAG_RE.test(content), [content]);
  const plainText = React.useMemo(() => extractPlainText(content), [content]);
  const isCollapsible = plainText.length > collapseThreshold;

  const cleanHtml = React.useMemo(() => {
    if (!isHtml) return "";
    if (typeof window === "undefined") {
      return plainText;
    }
    return DOMPurify.sanitize(content, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
    });
  }, [content, isHtml, plainText]);

  if (!plainText) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className={cn(
          "relative transition-all",
          isCollapsible && !expanded && "max-h-[8.5em] overflow-hidden"
        )}
      >
        {isHtml ? (
          <div
            className="editorial-prose font-serif text-[16px] leading-[1.75] text-[#242424]/85 break-words [&_strong]:font-semibold [&_strong]:text-[#242424] [&_b]:font-semibold [&_b]:text-[#242424]"
            dangerouslySetInnerHTML={{ __html: cleanHtml }}
          />
        ) : (
          <p className="font-serif text-[16px] leading-[1.75] text-[#242424]/85 whitespace-pre-line break-words">
            {content}
          </p>
        )}

        {isCollapsible && !expanded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#F7F4ED] via-[#F7F4ED]/80 to-transparent"
          />
        )}
      </div>

      {isCollapsible && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1A8917] hover:text-[#156D12] transition-colors cursor-pointer"
        >
          {expanded ? (
            <>
              <span>Thu gọn</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Xem thêm mô tả</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      )}
    </div>
  );
}
