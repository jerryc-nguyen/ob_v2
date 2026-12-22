import { axiosClient } from "@shared/api/axiosClient";
import type { ApiResponse, PaginatedData } from "@shared/types/api";
import type { BookItem } from "@domain/books";
import type { CollectionItem } from "@domain/collections";

export const searchApi = {
  searchBooks: async (q: string, page = 1) => {
    const res = await axiosClient.get<ApiResponse<PaginatedData<BookItem>>>("/search/books", {
      params: { q, page },
    });
    return res.data;
  },
  autocomplete: async (q: string) => {
    const res = await axiosClient.get<ApiResponse<{ books: BookItem[]; collections: CollectionItem[] }>>(
      "/search/autocomplete",
      { params: { q } }
    );
    return res.data;
  },
};
