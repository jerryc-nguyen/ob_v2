import { useQuery } from "@tanstack/react-query";
import { reviewsApi } from "../apis";

export function useFeeds(sort: "latest" | "most_favorited" = "latest", userSlug?: string, page = 1) {
  return useQuery({
    queryKey: ["feeds", sort, userSlug || "all", page],
    queryFn: () => reviewsApi.getFeeds({ sort, user_slug: userSlug, page }),
  });
}

export function useBookReviews(bookSlug: string, page = 1) {
  return useQuery({
    queryKey: ["book-reviews", bookSlug, page],
    queryFn: () => reviewsApi.getBookReviews(bookSlug, page),
    enabled: Boolean(bookSlug),
  });
}
