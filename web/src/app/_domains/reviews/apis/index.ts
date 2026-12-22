import { axiosClient } from "@shared/api/axiosClient";
import type { ApiResponse, PaginatedData } from "@shared/types/api";
import type { CommentItem, ReviewItem } from "../types";

export const reviewsApi = {
  getFeeds: async (params?: { sort?: "latest" | "most_favorited"; user_slug?: string; page?: number }) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<ReviewItem>>>("/feeds", { params });
    return res.data;
  },
  getBookReviews: async (bookSlug: string, page = 1) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<ReviewItem>>>(`/books/${bookSlug}/reviews`, {
      params: { page },
    });
    return res.data;
  },
  getReview: async (id: number) => {
    const res = await axiosClient.get<ApiResponse<ReviewItem>>(`/reviews/${id}`);
    return res.data;
  },
  createReview: async (payload: { book_slug: string; title?: string; content: string; vote_star: number }) => {
    const res = await axiosClient.post<ApiResponse<ReviewItem>>("/reviews", payload);
    return res.data;
  },
  updateReview: async (id: number, payload: { title?: string; content: string; vote_star: number }) => {
    const res = await axiosClient.patch<ApiResponse<ReviewItem>>(`/reviews/${id}`, payload);
    return res.data;
  },
  createComment: async (payload: { commentable_type: "Post"; commentable_id: number; comment: string; parent_id?: number }) => {
    const res = await axiosClient.post<ApiResponse<CommentItem>>("/comments", payload);
    return res.data;
  },
  toggleVote: async (votable_type: "Post" | "Comment" | "ProductCollection", votable_id: number) => {
    const res = await axiosClient.post<ApiResponse<{ voted: boolean; votes_count: number }>>("/votes/toggle", {
      votable_type,
      votable_id,
    });
    return res.data;
  },
};
