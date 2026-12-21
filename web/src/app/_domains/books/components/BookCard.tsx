"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { BookCoverImage } from "./BookCoverImage";
import type { BookItem } from "../types";

export function BookCard({
  book,
  variant = "grid",
}: {
  book: BookItem;
  variant?: "grid" | "compact";
}) {
  const href = `/books/${book.slug || book.product_key}`;
  const rating = (book.obook_rating_average || book.rating_average || 0).toFixed(1);

  if (variant === "compact") {
    return (
      <Link href={href} className="group flex items-start gap-4 py-1.5">
        <div className="w-16 shrink-0 shadow-xs rounded-sm overflow-hidden transition-opacity group-hover:opacity-90">
          <BookCoverImage src={book.cover_image_url} title={book.name} />
        </div>
        <div className="min-w-0 flex-1 space-y-1 pt-0.5">
          <h3 className="line-clamp-2 font-serif text-[15px] font-bold leading-snug text-[#242424] group-hover:underline decoration-[#242424]/40 underline-offset-2">
            {book.name}
          </h3>
          {book.author && (
            <p className="line-clamp-1 text-xs text-[#6B6B6B]">{book.author}</p>
          )}
          <div className="flex items-center gap-2 pt-1 text-xs text-[#6B6B6B]">
            <span className="inline-flex items-center gap-1 font-medium text-[#242424]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {rating}
            </span>
            <span>·</span>
            <span>{book.owners_count || 1} độc giả</span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className="group flex h-full flex-col">
      <div className="mb-3 overflow-hidden rounded-sm transition-opacity group-hover:opacity-90">
        <BookCoverImage src={book.cover_image_url} title={book.name} />
      </div>
      <h3 className="line-clamp-2 font-serif text-[15px] font-bold leading-snug text-[#242424] group-hover:underline decoration-[#242424]/40 underline-offset-2">
        {book.name}
      </h3>
      {book.author && (
        <p className="mt-1 line-clamp-1 text-xs text-[#6B6B6B]">{book.author}</p>
      )}
      <div className="mt-auto pt-2 flex items-center gap-2 text-xs text-[#6B6B6B]">
        <span className="inline-flex items-center gap-1">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {rating}
        </span>
        <span>·</span>
        <span>{book.owners_count || 1} độc giả</span>
      </div>
    </Link>
  );
}
