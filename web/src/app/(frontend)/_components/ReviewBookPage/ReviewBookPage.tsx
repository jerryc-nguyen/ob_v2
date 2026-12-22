"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@components/ui/button";
import { Separator } from "@components/ui/separator";
import { useRootStore } from "@shared/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { useBookDetail } from "@domain/books";
import { reviewsApi, useBookReviews } from "@domain/reviews";

export const ReviewBookPage = observer(function ReviewBookPage({ slug }: { slug: string }) {
  const router = useRouter();
  const rootStore = useRootStore();
  const queryClient = useQueryClient();
  const { data: bookRes } = useBookDetail(slug);
  const { data: reviewsRes } = useBookReviews(slug);
  const currentUserId = authStore.currentUser?.id;

  const existingReview = React.useMemo(() => {
    if (!currentUserId || !reviewsRes?.data?.items) return null;
    return reviewsRes.data.items.find((r) => r.user?.id === currentUserId && r.confirmed_origin) || null;
  }, [reviewsRes, currentUserId]);

  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [voteStar, setVoteStar] = React.useState(5);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (existingReview) {
      setTitle(existingReview.title || "");
      setContent(existingReview.content || "");
      setVoteStar(existingReview.vote_star || 5);
    }
  }, [existingReview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authStore.isAuthenticated) {
      rootStore.openLoginModal();
      return;
    }
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      const res = existingReview
        ? await reviewsApi.updateReview(existingReview.id, {
            title: title.trim() || undefined,
            content: content.trim(),
            vote_star: voteStar,
          })
        : await reviewsApi.createReview({
            book_slug: slug,
            title: title.trim() || undefined,
            content: content.trim(),
            vote_star: voteStar,
          });

      if (res.status) {
        toast.success(existingReview ? "Đã cập nhật review!" : "Đã đăng review!");
        queryClient.invalidateQueries({ queryKey: ["book", slug] });
        queryClient.invalidateQueries({ queryKey: ["book-reviews", slug] });
        queryClient.invalidateQueries({ queryKey: ["feeds"] });
        router.push(`/books/${slug}`);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Không thể lưu review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[740px] px-4 sm:px-6 py-8 sm:py-12">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Distraction-Free Editorial Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-[#6B6B6B]">
            <Link
              href={`/books/${slug}`}
              className="inline-flex items-center gap-1.5 hover:text-[#242424] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại sách</span>
            </Link>
            <span>·</span>
            <span>{existingReview ? "Đang chỉnh sửa bài viết" : "Bản nháp review mới"}</span>
          </div>

          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? "Đang lưu..." : existingReview ? "Cập nhật review" : "Đăng review"}
          </Button>
        </div>

        {/* Book Context + Star Rating Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#F7F4ED] px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#6B6B6B]">Đang viết review về</p>
            <p className="font-serif text-base font-semibold text-[#242424] truncate">
              {bookRes?.data?.name || slug}
            </p>
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Đánh giá sao">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setVoteStar(star)}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
                aria-label={`${star} sao`}
              >
                <Star
                  className={`h-5 w-5 ${
                    star <= voteStar ? "fill-amber-400 text-amber-400" : "text-[#CCCCCC]"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <Separator />

        {/* Borderless Medium Writing Canvas */}
        <div className="space-y-4 pt-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề bài viết của bạn..."
            aria-label="Tiêu đề"
            className="w-full border-0 bg-transparent font-serif text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-[#242424] placeholder:text-[#B3B3B3] focus:outline-none"
          />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            required
            placeholder="Kể lại câu chuyện, điểm ấn tượng hoặc những bài học bạn rút ra từ cuốn sách này..."
            aria-label="Nội dung review"
            className="w-full min-h-[340px] resize-y border-0 bg-transparent font-serif text-lg leading-[1.85] text-[#242424] placeholder:text-[#B3B3B3] focus:outline-none"
          />
        </div>
      </form>
    </div>
  );
});
