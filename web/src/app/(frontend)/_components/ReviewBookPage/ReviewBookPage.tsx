"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Textarea } from "@components/ui/textarea";
import { Button } from "@components/ui/button";
import { useRootStore } from "@common/stores/StoreProvider";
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
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {existingReview ? "Chỉnh sửa Review" : "Viết Review Sách"}
          </h1>
          {bookRes?.data && (
            <p className="mt-1 text-sm text-emerald-700 font-medium">📖 {bookRes.data.name}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Đánh giá sao</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setVoteStar(star)}
                  className="p-1 cursor-pointer"
                  aria-label={`${star} sao`}
                >
                  <Star
                    className={`h-6 w-6 ${star <= voteStar ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Tiêu đề (tuỳ chọn)</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tóm tắt cảm nhận của bạn..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Nội dung review *</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={7}
              required
              placeholder="Chia sẻ điều bạn thích, điểm ấn tượng hoặc bài học từ cuốn sách..."
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Đang lưu..." : existingReview ? "Cập nhật review" : "Đăng review"}
          </Button>
        </form>
      </Card>
    </div>
  );
});
