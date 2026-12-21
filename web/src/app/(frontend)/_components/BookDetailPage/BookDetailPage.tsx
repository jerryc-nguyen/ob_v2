"use client";

import Link from "next/link";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { BookPlus, PenLine, Star, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@components/ui/button";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { BookCoverImage, booksApi, useBookDetail } from "@domain/books";
import { ReviewCard, useBookReviews } from "@domain/reviews";
import { ShelfSelector } from "@domain/collections";

export const BookDetailPage = observer(function BookDetailPage({ slug }: { slug: string }) {
  const rootStore = useRootStore();
  const queryClient = useQueryClient();
  const { data: bookRes, isLoading } = useBookDetail(slug);
  const { data: reviewsRes } = useBookReviews(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10 space-y-8">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  const book = bookRes?.data;
  if (!book) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-20 text-center space-y-2">
        <p className="font-serif text-xl text-[#242424]">Không tìm thấy thông tin sách.</p>
        <Link href="/" className="text-sm text-[#1A8917] hover:underline">
          Quay về trang chủ
        </Link>
      </div>
    );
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

  const reviewItems = reviewsRes?.data?.items || [];

  return (
    <div>
      {/* Warm Paper Editorial Book Header */}
      <section className="border-b border-[#E6E6E6] bg-[#F7F4ED]">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10 sm:py-12">
          <div className="grid gap-8 md:grid-cols-[200px_1fr] md:gap-10 items-start">
            <div className="w-[170px] sm:w-[200px] mx-auto md:mx-0 shadow-[0_12px_28px_rgba(0,0,0,0.08)] rounded-sm">
              <BookCoverImage src={book.cover_image_url} title={book.name} />
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-[#242424]">
                  {book.name}
                </h1>
                {book.author && (
                  <p className="text-base text-[#6B6B6B]">
                    Tác giả <span className="font-medium text-[#242424]">{book.author}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#6B6B6B]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#242424]">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {(book.obook_rating_average || book.rating_average || 0).toFixed(1)}
                  <span className="font-normal text-[#6B6B6B]">
                    ({book.obook_rating_count || book.rating_count} đánh giá)
                  </span>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#6B6B6B]" />
                  {book.owners_count} độc giả đang lưu
                </span>
              </div>

              {book.description && (
                <p className="font-serif text-[16px] leading-[1.75] text-[#242424]/85 whitespace-pre-line">
                  {book.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild>
                  <Link href={`/books/${book.slug || book.product_key}/review`}>
                    <PenLine className="h-4 w-4" />
                    Viết Review
                  </Link>
                </Button>
                <Button variant="dark" onClick={handleAddToLibrary}>
                  <BookPlus className="h-4 w-4" />
                  Thêm vào thư viện
                </Button>
                <ShelfSelector bookId={book.id} />
              </div>

              {book.collections.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#6B6B6B]">
                    Có mặt trong bộ sưu tập
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {book.collections.map((c) => (
                      <Link key={c.id} href={`/collections/${c.slug}`}>
                        <Badge variant="paper" className="hover:border-[#242424]">
                          {c.name}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Community Reviews Reading Stream */}
      <section className="mx-auto max-w-[680px] px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex items-center justify-between border-b border-[#F2F2F2] pb-4">
          <h2 className="font-serif text-2xl font-bold text-[#242424]">
            Bài viết & Đánh giá ({book.reviews_count})
          </h2>
          <Link
            href={`/books/${book.slug || book.product_key}/review`}
            className="text-sm font-medium text-[#1A8917] hover:text-[#156D12]"
          >
            Viết cảm nhận
          </Link>
        </div>

        {reviewItems.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-serif text-lg text-[#242424]">
              Chưa có bài review nào cho cuốn sách này.
            </p>
            <p className="text-sm text-[#6B6B6B]">
              Hãy là người đầu tiên chia sẻ cảm nhận và bài học từ cuốn sách.
            </p>
            <div className="pt-2">
              <Button variant="outline" asChild>
                <Link href={`/books/${book.slug || book.product_key}/review`}>
                  Viết review đầu tiên
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div>
            {reviewItems.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
});
