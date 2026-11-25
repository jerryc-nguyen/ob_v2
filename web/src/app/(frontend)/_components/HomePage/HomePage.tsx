"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookMarked, Sparkles } from "lucide-react";
import { BookCard, useBooksList } from "@domain/books";
import { ReviewCard, useFeeds } from "@domain/reviews";
import { CollectionCard, useCollections } from "@domain/collections";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { Skeleton } from "@components/ui/skeleton";

export function HomePage() {
  const [filter, setFilter] = React.useState<"recent" | "popular" | "trending">("recent");
  const { data: booksData, isLoading: loadingBooks } = useBooksList(filter);
  const { data: feedsData, isLoading: loadingFeeds } = useFeeds("latest");
  const { data: collectionsData } = useCollections();

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-600 p-8 text-white shadow-sm">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" /> Cộng đồng đọc & chia sẻ sách
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Khám phá cuốn sách tiếp theo của bạn</h1>
          <p className="text-sm text-emerald-50">
            Lưu giữ thư viện sách cá nhân, đọc review chân thực và bình chọn những bộ sưu tập sách hay nhất.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <BookMarked className="h-5 w-5 text-emerald-600" /> Khám phá sách
          </h2>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <TabsList>
              <TabsTrigger active={filter === "recent"} onClick={() => setFilter("recent")}>Mới nhất</TabsTrigger>
              <TabsTrigger active={filter === "popular"} onClick={() => setFilter("popular")}>Phổ biến</TabsTrigger>
              <TabsTrigger active={filter === "trending"} onClick={() => setFilter("trending")}>Thịnh hành</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {loadingBooks ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="aspect-[2/3] w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {(booksData?.data?.items || []).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </section>

      {(collectionsData?.data?.items || []).length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Bộ sưu tập nổi bật</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collectionsData!.data.items.slice(0, 6).map((col) => (
              <CollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Review mới nhất</h2>
          <Link href="/feeds" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline">
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loadingFeeds ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(feedsData?.data?.items || []).slice(0, 4).map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
