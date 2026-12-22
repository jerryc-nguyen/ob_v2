"use client";

import * as React from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { ArrowRight } from "lucide-react";
import { BookCard, useBooksList } from "@domain/books";
import { ReviewCard, useFeeds } from "@domain/reviews";
import { useCollections } from "@domain/collections";
import { authStore } from "@domain/auth";
import { useRootStore } from "@shared/stores/StoreProvider";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { Button } from "@components/ui/button";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";

export const HomePage = observer(function HomePage() {
  const rootStore = useRootStore();
  const [feedSort, setFeedSort] = React.useState<"latest" | "most_favorited">("latest");
  const [bookFilter, setBookFilter] = React.useState<"recent" | "popular" | "trending">("recent");

  const { data: feedsData, isLoading: loadingFeeds } = useFeeds(feedSort);
  const { data: booksData, isLoading: loadingBooks } = useBooksList(bookFilter);
  const { data: collectionsData } = useCollections();

  const books = booksData?.data?.items || [];
  const reviews = feedsData?.data?.items || [];
  const collections = collectionsData?.data?.items || [];

  return (
    <div>
      {/* Warm Paper Editorial Hero */}
      <section className="border-b border-[#242424] bg-[#F7F4ED]">
        <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-12 sm:py-16">
          <div className="max-w-2xl space-y-5">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-medium leading-[1.08] tracking-tight text-[#242424]">
              Nơi những trang sách hóa thành câu chuyện.
            </h1>
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#242424]/80">
              Đọc những bài review chân thực, viết lại cảm nhận của riêng bạn và lưu giữ thư viện sách yêu thích.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="dark" size="lg" asChild>
                <Link href="/feeds">Khám phá bảng tin</Link>
              </Button>
              {!authStore.isAuthenticated && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={rootStore.openLoginModal}
                  className="bg-transparent border-[#242424] text-[#242424] hover:bg-[#242424] hover:text-white"
                >
                  Bắt đầu viết
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile / Tablet Featured Books Strip */}
      <section className="border-b border-[#F2F2F2] bg-white lg:hidden">
        <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#242424]">Sách nổi bật</h2>
            <Tabs
              value={bookFilter}
              onValueChange={(v) => setBookFilter(v as typeof bookFilter)}
              className="w-auto"
            >
              <TabsList className="gap-4 border-b-0">
                <TabsTrigger value="recent" className="pb-1 text-xs">Mới</TabsTrigger>
                <TabsTrigger value="popular" className="pb-1 text-xs">Phổ biến</TabsTrigger>
                <TabsTrigger value="trending" className="pb-1 text-xs">Thịnh hành</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {loadingBooks ? (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="aspect-[2/3] w-28 shrink-0 rounded-sm" />
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {books.slice(0, 8).map((book) => (
                <div key={book.id} className="w-28 shrink-0">
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Medium 2-Column Editorial Layout */}
      <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-8 lg:py-10">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-12 xl:gap-16">
          {/* Left Main Reading Column (~680px) */}
          <div className="min-w-0 flex-1 max-w-[680px]">
            <div className="sticky top-16 z-20 bg-white/95 backdrop-blur pt-1">
              <Tabs
                value={feedSort}
                onValueChange={(v) => setFeedSort(v as typeof feedSort)}
              >
                <TabsList>
                  <TabsTrigger value="latest">Mới nhất</TabsTrigger>
                  <TabsTrigger value="most_favorited">Yêu thích nhất</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="mt-2">
              {loadingFeeds ? (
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
                  <p className="font-serif text-lg text-[#242424]">Chưa có bài viết nào.</p>
                  <p className="text-sm text-[#6B6B6B]">
                    Hãy chọn một cuốn sách yêu thích và chia sẻ bài review đầu tiên của bạn.
                  </p>
                </div>
              ) : (
                <div>
                  {reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} variant="compact" />
                  ))}
                  <div className="pt-6">
                    <Link
                      href="/feeds"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1A8917] hover:text-[#156D12] transition-colors"
                    >
                      Xem thêm bài viết trên Bảng tin
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Sidebar (Desktop) */}
          <aside className="hidden lg:block w-[320px] xl:w-[360px] shrink-0 border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-10">
            {/* Staff Picks / Featured Books */}
            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#242424]">Sách nổi bật</h2>
              <Tabs
                value={bookFilter}
                onValueChange={(v) => setBookFilter(v as typeof bookFilter)}
              >
                <TabsList className="gap-4">
                  <TabsTrigger value="recent" className="pb-2 text-xs">Mới nhất</TabsTrigger>
                  <TabsTrigger value="popular" className="pb-2 text-xs">Phổ biến</TabsTrigger>
                  <TabsTrigger value="trending" className="pb-2 text-xs">Thịnh hành</TabsTrigger>
                </TabsList>
              </Tabs>

              {loadingBooks ? (
                <div className="space-y-4 pt-1">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="flex gap-4">
                      <Skeleton className="h-[120px] w-20 shrink-0 rounded-sm" />
                      <div className="flex-1 space-y-2 pt-1">
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4 pt-1">
                  {books.slice(0, 5).map((book) => (
                    <BookCard key={book.id} book={book} variant="compact" />
                  ))}
                </div>
              )}
            </section>

            {/* Recommended Collections / Reading Lists */}
            {collections.length > 0 && (
              <section className="space-y-3.5 border-t border-[#F2F2F2] pt-8">
                <h2 className="text-sm font-semibold text-[#242424]">Bộ sưu tập đề xuất</h2>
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
    </div>
  );
});
