"use client";

import * as React from "react";
import Link from "next/link";
import { MessageCircle, Star } from "lucide-react";
import { Avatar } from "@components/ui/avatar";
import { BookCoverImage } from "@domain/books";
import { SafeReviewContent } from "./SafeReviewContent";
import { VoteButton } from "./VoteButton";
import { CommentThread } from "./CommentThread";
import type { ReviewItem } from "../types";

function stripHtmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function estimateReadingMinutes(text: string): number {
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

export function ReviewCard({
  review,
  variant = "full",
}: {
  review: ReviewItem;
  variant?: "compact" | "full";
}) {
  const [showComments, setShowComments] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);

  const rawHtml = review.safe_content_html || review.content || "";
  const plainText = React.useMemo(() => stripHtmlToText(rawHtml), [rawHtml]);
  const readingMinutes = React.useMemo(() => estimateReadingMinutes(plainText), [plainText]);

  const formattedDate = review.created_at
    ? new Date(review.created_at).toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "short",
      })
    : "";

  const headline = review.title?.trim() || review.book?.name || "Cảm nhận sách";
  const isLongContent = plainText.length > 160;

  if (variant === "compact") {
    return (
      <article className="border-b border-[#F2F2F2] py-7 first:pt-3 last:border-b-0">
        <div className="flex items-start justify-between gap-6 sm:gap-10">
          {/* Left Story Column */}
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="block text-left group cursor-pointer"
            >
              <h3 className="font-sans text-xl sm:text-[22px] font-bold leading-[1.25] tracking-tight text-[#242424] group-hover:underline decoration-[#242424]/40 underline-offset-4 line-clamp-2">
                {headline}
              </h3>
            </button>

            {expanded ? (
              <div className="mt-3 space-y-3">
                <SafeReviewContent html={rawHtml} />
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="text-xs font-medium text-[#1A8917] hover:text-[#156D12] cursor-pointer"
                >
                  Thu gọn
                </button>
              </div>
            ) : (
              plainText && (
                <p
                  onClick={() => setExpanded(true)}
                  className="mt-2 line-clamp-2 text-[15px] leading-[1.55] text-[#6B6B6B] cursor-pointer"
                >
                  {plainText}
                </p>
              )
            )}

            {/* Medium Blog Style Byline + Metadata Row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-[#6B6B6B]">
              <Link
                href={`/users/${review.user?.slug || review.user?.id}`}
                className="inline-flex items-center gap-2 text-[#242424] hover:underline underline-offset-2"
              >
                <Avatar
                  src={review.user?.avatar_url}
                  fallback={review.user?.name || "U"}
                  className="h-5 w-5 text-[9px]"
                />
                <span className="font-normal text-[#6B6B6B] hover:text-[#242424]">
                  {review.user?.name}
                </span>
              </Link>

              {formattedDate && (
                <>
                  <span>·</span>
                  <time dateTime={review.created_at}>{formattedDate}</time>
                </>
              )}

              <span>·</span>
              <span>{readingMinutes} phút đọc</span>

              {review.book && review.title && (
                <>
                  <span>·</span>
                  <Link
                    href={`/books/${review.book.slug || review.book.product_key}`}
                    className="max-w-[200px] truncate text-[#6B6B6B] hover:text-[#242424] hover:underline underline-offset-2"
                  >
                    {review.book.name}
                  </Link>
                </>
              )}
            </div>

            {/* Subtle Action Row */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {review.vote_star > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F4ED] px-2 py-0.5 text-xs font-medium text-[#242424]">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {review.vote_star}/5
                </span>
              )}
              <VoteButton
                votableType="Post"
                votableId={review.id}
                initialCount={review.cached_votes_up}
              />
              <button
                type="button"
                onClick={() => setShowComments((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[#6B6B6B] transition-colors hover:bg-[#F2F2F2] hover:text-[#242424] cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{review.comments_count || review.comments.length} bình luận</span>
              </button>
              {isLongContent && !expanded && (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="ml-auto text-xs font-medium text-[#1A8917] hover:text-[#156D12] cursor-pointer"
                >
                  Đọc tiếp
                </button>
              )}
            </div>
          </div>

          {/* Right Medium Blog 16:10 Thumbnail Frame */}
          {review.book && (
            <Link
              href={`/books/${review.book.slug || review.book.product_key}`}
              className="hidden sm:flex w-32 md:w-40 aspect-[16/10] shrink-0 items-center justify-center rounded-sm border border-[#F2F2F2] bg-[#F7F4ED] p-2 transition-opacity hover:opacity-90"
              aria-label={review.book.name}
            >
              <div className="h-full aspect-[2/3] shadow-xs">
                <BookCoverImage src={review.book.cover_image_url} title={review.book.name} />
              </div>
            </Link>
          )}
        </div>

        {showComments && <CommentThread postId={review.id} comments={review.comments || []} />}
      </article>
    );
  }

  return (
    <article className="border-b border-[#F2F2F2] py-7 first:pt-2 last:border-b-0">
      {/* Author Byline */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B6B6B]">
        <Link
          href={`/users/${review.user?.slug || review.user?.id}`}
          className="inline-flex items-center gap-2 text-[#242424] hover:underline underline-offset-2"
        >
          <Avatar
            src={review.user?.avatar_url}
            fallback={review.user?.name || "U"}
            className="h-6 w-6 text-[10px]"
          />
          <span className="font-medium">{review.user?.name}</span>
        </Link>
        {review.book && (
          <>
            <span>trong</span>
            <Link
              href={`/books/${review.book.slug || review.book.product_key}`}
              className="font-medium text-[#242424] hover:underline underline-offset-2 line-clamp-1 max-w-[260px]"
            >
              {review.book.name}
            </Link>
          </>
        )}
        {formattedDate && (
          <>
            <span>·</span>
            <time dateTime={review.created_at}>{formattedDate}</time>
          </>
        )}
        <span>·</span>
        <span>{readingMinutes} phút đọc</span>
      </div>

      {/* Story Body + Optional Book Thumbnail */}
      <div className="mt-3 flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-2">
          {review.title && (
            <h3 className="font-serif text-xl sm:text-[22px] font-bold leading-snug tracking-tight text-[#242424]">
              {review.title}
            </h3>
          )}
          <SafeReviewContent html={rawHtml} />
        </div>

        {review.book && (
          <Link
            href={`/books/${review.book.slug || review.book.product_key}`}
            className="hidden sm:block w-20 md:w-24 shrink-0 pt-0.5 transition-opacity hover:opacity-90"
            aria-label={review.book.name}
          >
            <BookCoverImage src={review.book.cover_image_url} title={review.book.name} />
          </Link>
        )}
      </div>

      {/* Story Footer Actions */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {review.vote_star > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F4ED] px-2.5 py-1 text-xs font-medium text-[#242424]">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {review.vote_star}/5
          </span>
        )}
        <VoteButton votableType="Post" votableId={review.id} initialCount={review.cached_votes_up} />
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[#6B6B6B] transition-colors hover:bg-[#F2F2F2] hover:text-[#242424] cursor-pointer"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>{review.comments_count || review.comments.length} bình luận</span>
        </button>
      </div>

      {showComments && <CommentThread postId={review.id} comments={review.comments || []} />}
    </article>
  );
}
