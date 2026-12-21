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
  const isOwner = Boolean(
    authStore.currentUser && profileUser && authStore.currentUser.id === profileUser.id
  );

  const books = booksRes?.data?.items || [];
  const collections = colsRes?.data?.items || [];
  const reviews = reviewsRes?.data?.items || [];

  if (loadingBooks) {
    return (
      <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const displayName = profileUser?.name || slug;

  return (
    <div className="mx-auto max-w-[1192px] px-4 sm:px-6 py-8 lg:py-12">
      {/* Mobile Author Bio Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#F2F2F2] pb-6 lg:hidden">
        <div className="flex items-center gap-4">
          <Avatar
            src={profileUser?.avatar_url}
            fallback={displayName}
            className="h-16 w-16 text-lg"
          />
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#242424]">{displayName}</h1>
            {profileUser?.about && (
              <p className="mt-1 text-sm text-[#6B6B6B]">{profileUser.about}</p>
            )}
          </div>
        </div>
        {isOwner && (
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Thêm sách
          </Button>
        )}
      </div>

      {/* Medium 2-Column Author Profile Layout */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-12 xl:gap-16">
        {/* Left Content Column (~680px) */}
        <div className="min-w-0 flex-1 max-w-[680px]">
          <h1 className="hidden lg:block mb-6 font-serif text-4xl font-bold tracking-tight text-[#242424]">
            {displayName}
          </h1>

          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList>
              <TabsTrigger value="library">
                Thư viện cá nhân ({books.length})
              </TabsTrigger>
              <TabsTrigger value="collections">
                Bộ sưu tập & Kệ ({collections.length})
              </TabsTrigger>
              <TabsTrigger value="reviews">
                Reviews ({reviews.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="mt-6">
            {tab === "library" &&
              (books.length === 0 ? (
                <p className="py-12 text-center font-serif text-base text-[#6B6B6B]">
                  Thư viện hiện chưa có cuốn sách nào.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4">
                  {books.map((book) => (
                    <BookCard key={book.id} book={book} />
                  ))}
                </div>
              ))}

            {tab === "collections" &&
              (collections.length === 0 ? (
                <p className="py-12 text-center font-serif text-base text-[#6B6B6B]">
                  Chưa có bộ sưu tập nào.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {collections.map((col) => (
                    <CollectionCard key={col.id} collection={col} />
                  ))}
                </div>
              ))}

            {tab === "reviews" &&
              (reviews.length === 0 ? (
                <p className="py-12 text-center font-serif text-base text-[#6B6B6B]">
                  Chưa có bài review nào được đăng.
                </p>
              ) : (
                <div>
                  {reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} variant="compact" />
                  ))}
                </div>
              ))}
          </div>
        </div>

        {/* Right Sticky Author Bio Rail (Desktop) */}
        <aside className="hidden lg:block w-[320px] xl:w-[340px] shrink-0 border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-5">
          <Avatar
            src={profileUser?.avatar_url}
            fallback={displayName}
            className="h-20 w-20 text-xl"
          />
          <div className="space-y-1.5">
            <h2 className="font-serif text-xl font-bold text-[#242424]">{displayName}</h2>
            <p className="text-xs text-[#6B6B6B]">
              {books.length} sách · {collections.length} bộ sưu tập · {reviews.length} review
            </p>
          </div>
          {profileUser?.about && (
            <p className="text-sm leading-relaxed text-[#6B6B6B]">{profileUser.about}</p>
          )}
          {isOwner && (
            <div className="pt-1">
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                Thêm sách vào thư viện
              </Button>
            </div>
          )}
        </aside>
      </div>

      <AddToLibraryModal open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
});
