"use client";

import Link from "next/link";
import { Badge } from "@components/ui/badge";
import type { CollectionItem } from "../types";

export function CollectionCard({ collection }: { collection: CollectionItem }) {
  const href =
    collection.is_default && collection.owner?.slug
      ? `/collections/${collection.slug}?user=${encodeURIComponent(collection.owner.slug)}`
      : `/collections/${collection.slug}`;

  return (
    <Link
      href={href}
      className="group block rounded-lg border border-[#F2F2F2] bg-[#F9F9F9]/70 p-4 transition-colors hover:border-[#E6E6E6] hover:bg-[#F7F4ED]/60"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-base font-bold leading-snug text-[#242424] group-hover:underline decoration-[#242424]/40 underline-offset-2 line-clamp-1">
          {collection.name}
        </h3>
        <Badge variant="paper" className="shrink-0 text-[11px]">
          {collection.books_count} sách
        </Badge>
      </div>
      {collection.description && (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6B6B6B]">
          {collection.description}
        </p>
      )}
    </Link>
  );
}
