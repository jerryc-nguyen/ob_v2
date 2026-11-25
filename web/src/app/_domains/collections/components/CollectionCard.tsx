"use client";

import Link from "next/link";
import { Layers } from "lucide-react";
import { Card } from "@components/ui/card";
import { Badge } from "@components/ui/badge";
import type { CollectionItem } from "../types";

export function CollectionCard({ collection }: { collection: CollectionItem }) {
  const href =
    collection.is_default && collection.owner?.slug
      ? `/collections/${collection.slug}?user=${encodeURIComponent(collection.owner.slug)}`
      : `/collections/${collection.slug}`;

  return (
    <Link href={href} className="block group">
      <Card className="p-4 transition-all hover:border-emerald-300 hover:shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-600 shrink-0" />
            <h3 className="font-semibold text-slate-900 group-hover:text-emerald-700 line-clamp-1">
              {collection.name}
            </h3>
          </div>
          <Badge variant="secondary">{collection.books_count} sách</Badge>
        </div>
        {collection.description && (
          <p className="mt-2 line-clamp-2 text-xs text-slate-500">{collection.description}</p>
        )}
      </Card>
    </Link>
  );
}
