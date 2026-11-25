export interface CommentItem {
  id: number;
  comment: string;
  commentable_type: string;
  commentable_id: number;
  parent_id: number | null;
  cached_votes_up: number;
  created_at: string;
  user: {
    id: number;
    name: string;
    slug: string;
    avatar_url: string | null;
  };
}

export interface ReviewItem {
  id: number;
  title: string | null;
  content: string;
  safe_content_html: string;
  vote_star: number;
  product_key: string;
  product_id: number | null;
  comments_count: number;
  cached_votes_up: number;
  confirmed_origin: boolean;
  created_at: string;
  updated_at: string;
  user: {
    id: number;
    name: string;
    slug: string;
    avatar_url: string | null;
  };
  book: {
    id: number;
    name: string;
    author: string | null;
    slug: string;
    product_key: string;
    cover_image_url: string | null;
  } | null;
  comments: CommentItem[];
}
