import type { BookItem } from "@domain/books";

export interface CollectionItem {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
  collection_type: string;
  is_default: boolean;
  books_count: number;
  owner_id: number | null;
  owner?: { id: number; name: string; slug: string } | null;
  created_at: string;
}

export interface CollectionDetailItem extends CollectionItem {
  items: Array<BookItem & { product_collection_id: number; votes_count: number }>;
}
