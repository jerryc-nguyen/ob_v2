import { axiosClient } from "@common/api/axiosClient";
import type { ApiResponse, PaginatedData } from "@common/types/api";
import type { CollectionDetailItem, CollectionItem } from "../types";

export const collectionsApi = {
  listCollections: async (params?: { user_slug?: string; page?: number; per_page?: number }) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<CollectionItem>>>("/collections", { params });
    return res.data;
  },
  getCollectionDetail: async (slug: string, page = 1, userSlug?: string) => {
    const res = await axiosClient.get<ApiResponse<CollectionDetailItem>>(`/collections/${slug}`, {
      params: { page, ...(userSlug ? { user_slug: userSlug } : {}) },
    });
    return res.data;
  },
  createCollection: async (payload: { name: string; description?: string; collection_type?: "collection" | "shelf" | "vote" }) => {
    const res = await axiosClient.post<ApiResponse<CollectionItem>>("/collections", payload);
    return res.data;
  },
  toggleBookInCollection: async (slug: string, bookId: number) => {
    const res = await axiosClient.post<ApiResponse<{ added: boolean; books_count: number }>>(`/collections/${slug}/toggle_book`, {
      book_id: bookId,
    });
    return res.data;
  },
};
