import type { PaginatedData } from "@shared/types/api";

export type CommentSort = "newest" | "oldest" | "top";

export interface CommentUser {
  id: number;
  name: string;
  slug: string;
  avatar_url: string | null;
}

export interface CommentItem {
  id: number;
  comment: string;
  commentable_type: string;
  commentable_id: number;
  parent_id: number | null;
  cached_votes_up: number;
  voted_by_me?: boolean;
  is_edited?: boolean;
  created_at: string;
  updated_at?: string;
  user: CommentUser | null;
  mentions?: CommentUser[];
}

export interface CommentThreadItem extends CommentItem {
  replies: CommentItem[];
  replies_count: number;
}

export interface CommentListData extends PaginatedData<CommentThreadItem> {
  total_comments: number;
}
