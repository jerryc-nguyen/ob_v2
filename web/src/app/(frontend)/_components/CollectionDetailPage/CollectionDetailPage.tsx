"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookCoverImage } from "@domain/books";
import { useCollectionDetail } from "@domain/collections";
import { VoteButton } from "@domain/reviews";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";

export function CollectionDetailPage({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const userSlug = searchParams.get("user") || undefined;
  const { data, isLoading } = useCollectionDetail(slug, 1, userSlug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="aspect-[2/3] w-full rounded-sm" />
          ))}
        </div>
      </div>
    );
  }

  const collection = data?.data;
  if (!collection) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-20 text-center space-y-2">
        <p className="font-serif text-xl text-[#242424]">Không tìm thấy bộ sưu tập.</p>
        <Link href="/" className="text-sm text-[#1A8917] hover:underline">
          Quay về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Warm Paper Editorial Collection Header */}
      <section className="border-b border-[#E6E6E6] bg-[#F7F4ED]">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-widest text-[#6B6B6B]">
                Bộ sưu tập sách
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-[#242424]">
                {collection.name}
              </h1>
              {collection.description && (
                <p className="font-serif text-base leading-relaxed text-[#242424]/80">
                  {collection.description}
                </p>
              )}
            </div>
            <Badge variant="paper" className="px-3.5 py-1.5 text-xs font-medium">
              {collection.books_count} cuốn sách
            </Badge>
          </div>
        </div>
      </section>

      {/* Curated Reading List Grid */}
      <section className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10">
        {collection.items.length === 0 ? (
          <p className="py-16 text-center font-serif text-lg text-[#6B6B6B]">
            Bộ sưu tập này chưa có cuốn sách nào.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-4">
            {collection.items.map((book) => (
              <div key={book.id} className="group flex flex-col">
                <Link href={`/books/${book.slug || book.product_key}`} className="block">
                  <div className="mb-3 overflow-hidden rounded-sm transition-opacity group-hover:opacity-90">
                    <BookCoverImage src={book.cover_image_url} title={book.name} />
                  </div>
                  <h3 className="line-clamp-2 font-serif text-[15px] font-bold leading-snug text-[#242424] group-hover:underline decoration-[#242424]/40 underline-offset-2">
                    {book.name}
                  </h3>
                </Link>
                <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#F2F2F2]">
                  <span className="text-xs text-[#6B6B6B] truncate">
                    {book.author || "Chưa rõ tác giả"}
                  </span>
                  <VoteButton
                    votableType="ProductCollection"
                    votableId={book.product_collection_id}
                    initialCount={book.votes_count}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
