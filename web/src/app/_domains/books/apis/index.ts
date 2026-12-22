import { axiosClient } from "@shared/api/axiosClient";
import type { ApiResponse, PaginatedData } from "@shared/types/api";
import type { BookDetailItem, BookItem } from "../types";
import type { UserProfile } from "@domain/auth";

export const booksApi = {
  listBooks: async (params?: { filter?: "trending" | "popular" | "recent"; page?: number; per_page?: number }) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<BookItem>>>("/books", { params });
    return res.data;
  },
  getBookDetail: async (slug: string) => {
    const res = await axiosClient.get<ApiResponse<BookDetailItem>>(`/books/${slug}`);
    return res.data;
  },
  getUserBooks: async (userSlug: string, params?: { page?: number; per_page?: number }) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<BookItem> & { user: UserProfile }>>(
      `/users/${userSlug}/books`,
      { params }
    );
    return res.data;
  },
  addMyBook: async (payload: { product_key?: string; name?: string; author?: string; description?: string }) => {
    const res = await axiosClient.post<ApiResponse<BookItem>>("/my_books", payload);
    return res.data;
  },
  deleteMyBook: async (id: number) => {
    const res = await axiosClient.delete<ApiResponse<null>>(`/my_books/${id}`);
    return res.data;
  },
};
