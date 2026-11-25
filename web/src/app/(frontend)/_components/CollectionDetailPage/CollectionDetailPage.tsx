"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookCoverImage } from "@domain/books";
import { useCollectionDetail } from "@domain/collections";
import { VoteButton } from "@domain/reviews";
import { Card } from "@components/ui/card";
import { Badge } from "@components/ui/badge";
import { Skeleton } from "@components/ui/skeleton";

export function CollectionDetailPage({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const userSlug = searchParams.get("user") || undefined;
  const { data, isLoading } = useCollectionDetail(slug, 1, userSlug);

  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;

  const collection = data?.data;
  if (!collection) {
    return <p className="py-12 text-center text-slate-500">Không tìm thấy bộ sưu tập.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{collection.name}</h1>
            {collection.description && <p className="mt-1 text-sm text-slate-600">{collection.description}</p>}
          </div>
          <Badge>{collection.books_count} cuốn sách</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {collection.items.map((book) => (
          <Card key={book.id} className="flex flex-col justify-between p-3">
            <Link href={`/books/${book.slug || book.product_key}`} className="block">
              <BookCoverImage src={book.cover_image_url} title={book.name} className="mb-2" />
              <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">{book.name}</h3>
            </Link>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-500 truncate">{book.author}</span>
              <VoteButton
                votableType="ProductCollection"
                votableId={book.product_collection_id}
                initialCount={book.votes_count}
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
