"use client";

import * as React from "react";
import Link from "next/link";
import { MessageSquare, Star } from "lucide-react";
import { Card } from "@components/ui/card";
import { Avatar } from "@components/ui/avatar";
import { SafeReviewContent } from "./SafeReviewContent";
import { VoteButton } from "./VoteButton";
import { CommentThread } from "./CommentThread";
import type { ReviewItem } from "../types";

export function ReviewCard({ review }: { review: ReviewItem }) {
  const [showComments, setShowComments] = React.useState(false);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/users/${review.user?.slug || review.user?.id}`} className="flex items-center gap-2.5">
          <Avatar src={review.user?.avatar_url} fallback={review.user?.name || "U"} />
          <div>
            <p className="text-sm font-semibold text-slate-900">{review.user?.name}</p>
            <p className="text-xs text-slate-400">{new Date(review.created_at).toLocaleDateString("vi-VN")}</p>
          </div>
        </Link>
        {review.vote_star > 0 && (
          <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {review.vote_star}/5
          </div>
        )}
      </div>

      {review.book && (
        <Link
          href={`/books/${review.book.slug || review.book.product_key}`}
          className="mt-3 block rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
        >
          📖 {review.book.name} {review.book.author ? `— ${review.book.author}` : ""}
        </Link>
      )}

      {review.title && <h4 className="mt-3 font-semibold text-slate-900">{review.title}</h4>}
      <div className="mt-2">
        <SafeReviewContent html={review.safe_content_html || review.content} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <VoteButton votableType="Post" votableId={review.id} initialCount={review.cached_votes_up} />
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {review.comments_count || review.comments.length} bình luận
        </button>
      </div>

      {showComments && <CommentThread postId={review.id} comments={review.comments || []} />}
    </Card>
  );
}
