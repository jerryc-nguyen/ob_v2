"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { Plus } from "lucide-react";
import { Avatar } from "@components/ui/avatar";
import { Button } from "@components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { Skeleton } from "@components/ui/skeleton";
import { authStore } from "@domain/auth";
import { AddToLibraryModal, BookCard, useUserBooks } from "@domain/books";
import { CollectionCard, useCollections } from "@domain/collections";
import { ReviewCard, useFeeds } from "@domain/reviews";

export const ProfilePage = observer(function ProfilePage({ slug }: { slug: string }) {
  const [tab, setTab] = React.useState<"library" | "collections" | "reviews">("library");
  const [addOpen, setAddOpen] = React.useState(false);

  const { data: booksRes, isLoading: loadingBooks } = useUserBooks(slug);
  const { data: colsRes } = useCollections(slug);
  const { data: reviewsRes } = useFeeds("latest", slug);

  const profileUser = booksRes?.data?.user;
  const isOwner = Boolean(authStore.currentUser && profileUser && authStore.currentUser.id === profileUser.id);

  if (loadingBooks) return <Skeleton className="h-64 w-full rounded-xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <Avatar
            src={profileUser?.avatar_url}
            fallback={profileUser?.name || slug}
            className="h-16 w-16 text-lg"
          />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{profileUser?.name || slug}</h1>
            {profileUser?.about && <p className="mt-1 text-sm text-slate-600">{profileUser.about}</p>}
          </div>
        </div>
        {isOwner && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Thêm sách vào thư viện
          </Button>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger active={tab === "library"} onClick={() => setTab("library")}>
            Thư viện cá nhân ({booksRes?.data?.items?.length || 0})
          </TabsTrigger>
          <TabsTrigger active={tab === "collections"} onClick={() => setTab("collections")}>
            Bộ sưu tập & Kệ ({colsRes?.data?.items?.length || 0})
          </TabsTrigger>
          <TabsTrigger active={tab === "reviews"} onClick={() => setTab("reviews")}>
            Reviews ({reviewsRes?.data?.items?.length || 0})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "library" && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {(booksRes?.data?.items || []).map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}

      {tab === "collections" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(colsRes?.data?.items || []).map((col) => (
            <CollectionCard key={col.id} collection={col} />
          ))}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          {(reviewsRes?.data?.items || []).map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}

      <AddToLibraryModal open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
});
