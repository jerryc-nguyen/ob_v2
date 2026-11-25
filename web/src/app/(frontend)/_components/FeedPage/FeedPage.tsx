"use client";

import * as React from "react";
import { ReviewCard, useFeeds } from "@domain/reviews";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { Skeleton } from "@components/ui/skeleton";

export function FeedPage() {
  const [sort, setSort] = React.useState<"latest" | "most_favorited">("latest");
  const { data, isLoading } = useFeeds(sort);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Community Feeds</h1>
          <p className="text-sm text-slate-500">Cảm nhận, đánh giá và thảo luận sách từ cộng đồng</p>
        </div>
        <Tabs value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <TabsList>
            <TabsTrigger active={sort === "latest"} onClick={() => setSort("latest")}>Mới nhất</TabsTrigger>
            <TabsTrigger active={sort === "most_favorited"} onClick={() => setSort("most_favorited")}>Yêu thích nhất</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (data?.data?.items || []).length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
          Chưa có bài viết nào trên bảng tin.
        </p>
      ) : (
        <div className="space-y-4">
          {data!.data.items.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
}
