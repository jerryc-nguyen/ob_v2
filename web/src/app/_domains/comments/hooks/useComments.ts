import { useInfiniteQuery } from "@tanstack/react-query";
import { commentsApi } from "../apis";
import type { CommentSort } from "../types";

export function commentsQueryKey(
  commentableType: string,
  commentableId: number,
  sort?: CommentSort
) {
  return sort
    ? ["comments", commentableType, commentableId, sort]
    : ["comments", commentableType, commentableId];
}

export function useComments(
  commentableType: string,
  commentableId: number,
  sort: CommentSort = "newest",
  perPage = 10
) {
  return useInfiniteQuery({
    queryKey: commentsQueryKey(commentableType, commentableId, sort),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      commentsApi.list({
        commentable_type: commentableType,
        commentable_id: commentableId,
        sort,
        page: pageParam,
        per_page: perPage,
      }),
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.data?.meta;
      if (!meta || meta.current_page >= meta.total_pages) return undefined;
      return meta.current_page + 1;
    },
    enabled: Boolean(commentableType) && Number.isFinite(commentableId) && commentableId > 0,
  });
}
