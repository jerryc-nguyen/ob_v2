import { axiosClient } from "@common/api/axiosClient";
import type { ApiResponse } from "@common/types/api";
import type { CommentItem, CommentListData, CommentSort, CommentUser } from "../types";

export const commentsApi = {
  list: async (params: {
    commentable_type: string;
    commentable_id: number;
    sort?: CommentSort;
    page?: number;
    per_page?: number;
  }) => {
    const res = await axiosClient.get<ApiResponse<CommentListData>>("/comments", { params });
    return res.data;
  },

  create: async (payload: {
    commentable_type: string;
    commentable_id: number;
    comment: string;
    parent_id?: number | null;
  }) => {
    const res = await axiosClient.post<ApiResponse<CommentItem>>("/comments", payload);
    return res.data;
  },

  update: async (id: number, comment: string) => {
    const res = await axiosClient.patch<ApiResponse<CommentItem>>(`/comments/${id}`, { comment });
    return res.data;
  },

  remove: async (id: number) => {
    const res = await axiosClient.delete<ApiResponse<null>>(`/comments/${id}`);
    return res.data;
  },

  toggleVote: async (commentId: number) => {
    const res = await axiosClient.post<ApiResponse<{ voted: boolean; votes_count: number }>>(
      "/votes/toggle",
      {
        votable_type: "Comment",
        votable_id: commentId,
      }
    );
    return res.data;
  },

  searchMentions: async (params: {
    q?: string;
    commentable_type?: string;
    commentable_id?: number;
    limit?: number;
  }) => {
    const res = await axiosClient.get<ApiResponse<{ items: CommentUser[] }>>("/comments/mentions", {
      params,
    });
    return res.data;
  },
};
