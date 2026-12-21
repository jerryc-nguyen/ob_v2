"use client";

import * as React from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { ArrowLeft, MessageCircle, PenLine, Star } from "lucide-react";
import { Avatar } from "@components/ui/avatar";
import { Button } from "@components/ui/button";
import { Skeleton } from "@components/ui/skeleton";
import { authStore } from "@domain/auth";
import { BookCoverImage } from "@domain/books";
import {
  CommentThread,
  SafeReviewContent,
  VoteButton,
  useReviewDetail,
} from "@domain/reviews";

function estimateReadingMinutes(html: string): number {
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").filter(Boolean).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

export const ReviewDetailPage = observer(function ReviewDetailPage({ id }: { id: number }) {
  const { data, isLoading } = useReviewDetail(id);

  if (isLoading) {
    return (
      <article className="mx-auto max-w-[680px] px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-3/4" />
        <div className="flex items-center gap-3 pt-2">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-44" />
          </div>
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </article>
    );
  }

  const review = data?.data;
  if (!review) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-20 text-center space-y-3">
        <p className="font-serif text-2xl font-bold text-[#242424]">Không tìm thấy bài viết.</p>
        <p className="text-sm text-[#6B6B6B]">
          Bài review này có thể đã bị gỡ hoặc đường dẫn không còn tồn tại.
        </p>
        <div className="pt-2">
          <Button variant="outline" asChild>
            <Link href="/feeds">Quay lại bảng tin</Link>
          </Button>
        </div>
      </div>
    );
  }

  const rawHtml = review.safe_content_html || review.content || "";
  const readingMinutes = estimateReadingMinutes(rawHtml);
  const formattedDate = review.created_at
    ? new Date(review.created_at).toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  const headline = review.title?.trim() || (review.book ? `Cảm nhận về ${review.book.name}` : "Bài viết review");
  const isOwner = Boolean(
    authStore.currentUser && review.user && authStore.currentUser.id === review.user.id
  );
  const commentsCount = review.comments_count || review.comments.length;

  return (
    <article className="mx-auto max-w-[680px] px-4 sm:px-6 py-8 sm:py-14">
      {/* Back navigation */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link
          href="/feeds"
          className="inline-flex items-center gap-1.5 text-sm text-[#6B6B6B] hover:text-[#242424] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Bảng tin</span>
        </Link>

        {isOwner && review.book && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/books/${review.book.slug || review.book.product_key}/review`}>
              <PenLine className="h-3.5 w-3.5" />
              Chỉnh sửa bài viết
            </Link>
          </Button>
        )}
      </div>

      {/* Article Title */}
      <h1 className="font-serif text-3xl sm:text-[40px] font-bold leading-[1.18] tracking-tight text-[#242424]">
        {headline}
      </h1>

      {/* Author Byline */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href={`/users/${review.user?.slug || review.user?.id}`}>
            <Avatar
              src={review.user?.avatar_url}
              fallback={review.user?.name || "U"}
              className="h-11 w-11 text-sm"
            />
          </Link>
          <div className="space-y-0.5">
            <Link
              href={`/users/${review.user?.slug || review.user?.id}`}
              className="block text-sm font-medium text-[#242424] hover:underline underline-offset-2"
            >
              {review.user?.name}
            </Link>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B6B6B]">
              <span>{readingMinutes} phút đọc</span>
              {formattedDate && (
                <>
                  <span>·</span>
                  <time dateTime={review.created_at}>{formattedDate}</time>
                </>
              )}
            </div>
          </div>
        </div>

        {review.vote_star > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F4ED] px-3 py-1 text-xs font-medium text-[#242424]">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {review.vote_star}/5
          </span>
        )}
      </div>

      {/* Top Hairline Action Bar */}
      <div className="my-7 flex items-center justify-between border-y border-[#F2F2F2] py-2.5">
        <div className="flex items-center gap-3">
          <VoteButton
            votableType="Post"
            votableId={review.id}
            initialCount={review.cached_votes_up}
          />
          <a
            href="#responses"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[#6B6B6B] transition-colors hover:bg-[#F2F2F2] hover:text-[#242424]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{commentsCount} bình luận</span>
          </a>
        </div>
      </div>

      {/* Warm Paper Book Context Card */}
      {review.book && (
        <Link
          href={`/books/${review.book.slug || review.book.product_key}`}
          className="group mb-9 flex items-center gap-4 rounded-xl border border-[#E6E6E6] bg-[#F7F4ED] p-4 transition-colors hover:border-[#242424]/40"
        >
          <div className="w-14 shrink-0 shadow-xs">
            <BookCoverImage src={review.book.cover_image_url} title={review.book.name} />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6B6B]">
              Review cho cuốn sách
            </p>
            <h2 className="font-serif text-base font-bold text-[#242424] group-hover:underline underline-offset-2 line-clamp-1">
              {review.book.name}
            </h2>
            {review.book.author && (
              <p className="text-xs text-[#6B6B6B] line-clamp-1">{review.book.author}</p>
            )}
          </div>
          <span className="hidden sm:inline-block text-xs font-medium text-[#1A8917] shrink-0">
            Xem sách →
          </span>
        </Link>
      )}

      {/* Long-form Editorial Prose */}
      <div className="my-8">
        <SafeReviewContent
          html={rawHtml}
          className="editorial-prose font-serif text-[18px] sm:text-[19px] leading-[1.85] text-[#242424] whitespace-pre-line break-words"
        />
      </div>

      {/* Bottom Responses Section */}
      <section id="responses" className="mt-12 border-t border-[#F2F2F2] pt-8">
        <h2 className="font-serif text-xl font-bold text-[#242424]">
          Bình luận ({commentsCount})
        </h2>
        <CommentThread postId={review.id} comments={review.comments || []} />
      </section>
    </article>
  );
});
