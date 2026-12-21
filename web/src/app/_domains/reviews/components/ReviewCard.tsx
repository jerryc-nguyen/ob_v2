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

export function ReviewCard({ review }: { review: ReviewItem }) {
  const [showComments, setShowComments] = React.useState(false);

  const formattedDate = review.created_at
    ? new Date(review.created_at).toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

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
      </div>

      {/* Story Body + Optional Book Thumbnail */}
      <div className="mt-3 flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-2">
          {review.title && (
            <h3 className="font-serif text-xl sm:text-[22px] font-bold leading-snug tracking-tight text-[#242424]">
              {review.title}
            </h3>
          )}
          <SafeReviewContent html={review.safe_content_html || review.content} />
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
