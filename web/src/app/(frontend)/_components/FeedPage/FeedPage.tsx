"use client";

import * as React from "react";
import Link from "next/link";
import { ReviewCard, useFeeds } from "@domain/reviews";
import { BookCard, useBooksList } from "@domain/books";
import { useCollections } from "@domain/collections";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";

export function FeedPage() {
  const [sort, setSort] = React.useState<"latest" | "most_favorited">("latest");
  const { data, isLoading } = useFeeds(sort);
  const { data: trendingBooksData } = useBooksList("trending");
  const { data: collectionsData } = useCollections();

  const reviews = data?.data?.items || [];
  const trendingBooks = trendingBooksData?.data?.items || [];
  const collections = collectionsData?.data?.items || [];

  return (
    <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-8 lg:py-10">
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-12 xl:gap-16">
        {/* Main Editorial Feed Column */}
        <div className="min-w-0 flex-1 max-w-[680px]">
          <header className="mb-6 space-y-1.5">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]">
              Bảng tin cộng đồng
            </h1>
            <p className="text-sm text-[#6B6B6B]">
              Cảm nhận, bài viết chuyên sâu và thảo luận sách từ các độc giả trên OBook.
            </p>
          </header>

          <div className="sticky top-16 z-20 bg-white/95 backdrop-blur pt-1">
            <Tabs value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
              <TabsList>
                <TabsTrigger value="latest">Mới nhất</TabsTrigger>
                <TabsTrigger value="most_favorited">Yêu thích nhất</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="mt-2">
            {isLoading ? (
              <div className="space-y-8 py-6">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="space-y-3 border-b border-[#F2F2F2] pb-7">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="font-serif text-lg text-[#242424]">Chưa có bài viết nào trên bảng tin.</p>
                <p className="text-sm text-[#6B6B6B]">
                  Các bài review mới nhất từ cộng đồng sẽ xuất hiện tại đây.
                </p>
              </div>
            ) : (
              <div>
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} variant="compact" />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Discovery Sidebar */}
        <aside className="hidden lg:block w-[320px] xl:w-[360px] shrink-0 border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-10">
          {trendingBooks.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#242424]">Sách đang thịnh hành</h2>
              <div className="space-y-4">
                {trendingBooks.slice(0, 5).map((book) => (
                  <BookCard key={book.id} book={book} variant="compact" />
                ))}
              </div>
            </section>
          )}

          {collections.length > 0 && (
            <section className="space-y-3.5 border-t border-[#F2F2F2] pt-8">
              <h2 className="text-sm font-semibold text-[#242424]">Bộ sưu tập nổi bật</h2>
              <div className="flex flex-wrap gap-2">
                {collections.slice(0, 10).map((col) => {
                  const href =
                    col.is_default && col.owner?.slug
                      ? `/collections/${col.slug}?user=${encodeURIComponent(col.owner.slug)}`
                      : `/collections/${col.slug}`;
                  return (
                    <Link key={col.id} href={href}>
                      <Badge className="px-3.5 py-1.5 text-[13px]">{col.name}</Badge>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
