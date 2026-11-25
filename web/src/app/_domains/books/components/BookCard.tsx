"use client";

import Link from "next/link";
import { Star, Users } from "lucide-react";
import { Card } from "@components/ui/card";
import { BookCoverImage } from "./BookCoverImage";
import type { BookItem } from "../types";

export function BookCard({ book }: { book: BookItem }) {
  return (
    <Link href={`/books/${book.slug || book.product_key}`} className="group block">
      <Card className="h-full overflow-hidden p-3 transition-all hover:-translate-y-0.5 hover:shadow-md">
        <BookCoverImage src={book.cover_image_url} title={book.name} className="mb-3" />
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-emerald-700">
          {book.name}
        </h3>
        {book.author && (
          <p className="mt-1 line-clamp-1 text-xs text-slate-500">{book.author}</p>
        )}
        <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {(book.obook_rating_average || book.rating_average || 0).toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {book.owners_count || 1}
          </span>
        </div>
      </Card>
    </Link>
  );
}
