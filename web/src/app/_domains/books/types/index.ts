export interface BookItem {
  id: number;
  slug: string;
  product_key: string;
  name: string;
  author: string | null;
  isbn13: number | null;
  description: string | null;
  cover_image_url: string | null;
  rating_average: number;
  rating_count: number;
  obook_rating_average: number;
  obook_rating_count: number;
  owners_count: number;
  owner_id: number | null;
  product_detail_id: number | null;
  created_at: string;
}

export interface BookDetailItem extends BookItem {
  reviews_count: number;
  collections: Array<{
    id: number;
    name: string;
    slug: string;
    books_count: number;
  }>;
}
