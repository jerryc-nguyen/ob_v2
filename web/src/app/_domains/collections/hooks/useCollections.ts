import { useQuery } from "@tanstack/react-query";
import { collectionsApi } from "../apis";

export function useCollections(userSlug?: string) {
  return useQuery({
    queryKey: ["collections", userSlug || "public"],
    queryFn: () => collectionsApi.listCollections(userSlug ? { user_slug: userSlug } : undefined),
  });
}

export function useCollectionDetail(slug: string, page = 1, userSlug?: string) {
  return useQuery({
    queryKey: ["collection", slug, page, userSlug || "all"],
    queryFn: () => collectionsApi.getCollectionDetail(slug, page, userSlug),
    enabled: Boolean(slug),
  });
}
