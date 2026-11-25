import { useQuery } from "@tanstack/react-query";
import { booksApi } from "../apis";

export function useBooksList(filter: "trending" | "popular" | "recent" = "recent", page = 1) {
  return useQuery({
    queryKey: ["books", filter, page],
    queryFn: () => booksApi.listBooks({ filter, page, per_page: 12 }),
  });
}

export function useBookDetail(slug: string) {
  return useQuery({
    queryKey: ["book", slug],
    queryFn: () => booksApi.getBookDetail(slug),
    enabled: Boolean(slug),
  });
}

export function useUserBooks(userSlug: string, page = 1) {
  return useQuery({
    queryKey: ["user-books", userSlug, page],
    queryFn: () => booksApi.getUserBooks(userSlug, { page, per_page: 20 }),
    enabled: Boolean(userSlug),
  });
}
