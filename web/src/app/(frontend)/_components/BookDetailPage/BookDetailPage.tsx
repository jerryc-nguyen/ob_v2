"use client";

import Link from "next/link";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { BookPlus, PenSquare, Star, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@components/ui/button";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { BookCoverImage, booksApi, useBookDetail } from "@domain/books";
import { ReviewCard, SafeReviewContent, useBookReviews } from "@domain/reviews";
import { ShelfSelector } from "@domain/collections";

export const BookDetailPage = observer(function BookDetailPage({ slug }: { slug: string }) {
  const rootStore = useRootStore();
  const queryClient = useQueryClient();
  const { data: bookRes, isLoading } = useBookDetail(slug);
  const { data: reviewsRes } = useBookReviews(slug);

  if (isLoading) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  const book = bookRes?.data;
  if (!book) {
    return <p className="py-12 text-center text-slate-500">Không tìm thấy thông tin sách.</p>;
  }

  const handleAddToLibrary = async () => {
    if (!authStore.isAuthenticated) {
      rootStore.openLoginModal();
      return;
    }
    try {
      const res = await booksApi.addMyBook({ product_key: book.product_key });
      if (res.status) {
        toast.success("Đã thêm sách vào thư viện của bạn!");
        queryClient.invalidateQueries({ queryKey: ["book", slug] });
        queryClient.invalidateQueries({ queryKey: ["books"] });
        queryClient.invalidateQueries({ queryKey: ["user-books"] });
      }
    } catch {
      toast.error("Không thể thêm sách vào thư viện");
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-[220px_1fr]">
        <BookCoverImage src={book.cover_image_url} title={book.name} className="max-w-[220px]" />
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{book.name}</h1>
            {book.author && <p className="mt-1 text-base text-slate-600">Tác giả: {book.author}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {(book.obook_rating_average || book.rating_average || 0).toFixed(1)} ({book.obook_rating_count || book.rating_count} đánh giá)
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-4 w-4 text-slate-400" />
              {book.owners_count} người sở hữu
            </span>
          </div>

          {book.description && (
            <SafeReviewContent
              html={book.description}
              className="text-sm leading-relaxed text-slate-700 space-y-2"
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button onClick={handleAddToLibrary}>
              <BookPlus className="h-4 w-4" />
              Thêm vào thư viện
            </Button>
            <ShelfSelector bookId={book.id} />
            <Link href={`/books/${book.slug || book.product_key}/review`}>
              <Button variant="secondary">
                <PenSquare className="h-4 w-4" />
                Viết Review
              </Button>
            </Link>
          </div>

          {book.collections.length > 0 && (
            <div className="pt-2">
              <p className="mb-1.5 text-xs font-medium text-slate-500">Có mặt trong bộ sưu tập:</p>
              <div className="flex flex-wrap gap-2">
                {book.collections.map((c) => (
                  <Link key={c.id} href={`/collections/${c.slug}`}>
                    <Badge variant="outline" className="hover:bg-emerald-50">{c.name}</Badge>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Đánh giá từ cộng đồng ({book.reviews_count})</h2>
        {(reviewsRes?.data?.items || []).length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            Chưa có review nào cho cuốn sách này. Hãy là người đầu tiên chia sẻ cảm nhận!
          </p>
        ) : (
          <div className="space-y-4">
            {reviewsRes!.data.items.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
});
