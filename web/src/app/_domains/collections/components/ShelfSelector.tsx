"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@components/ui/button";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { collectionsApi } from "../apis";
import { useCollections } from "../hooks/useCollections";

export const ShelfSelector = observer(function ShelfSelector({ bookId }: { bookId: number }) {
  const rootStore = useRootStore();
  const queryClient = useQueryClient();
  const userSlug = authStore.currentUser?.slug;
  const { data } = useCollections(userSlug);
  const [open, setOpen] = React.useState(false);

  const handleToggle = async (colSlug: string, colName: string) => {
    try {
      const res = await collectionsApi.toggleBookInCollection(colSlug, bookId);
      if (res.status) {
        toast.success(res.data.added ? `Đã thêm vào "${colName}"` : `Đã gỡ khỏi "${colName}"`);
        queryClient.invalidateQueries({ queryKey: ["collections"] });
        queryClient.invalidateQueries({ queryKey: ["collection"] });
        queryClient.invalidateQueries({ queryKey: ["book"] });
        setOpen(false);
      }
    } catch {
      toast.error("Không thể cập nhật kệ sách");
    }
  };

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => {
          if (!authStore.isAuthenticated) {
            rootStore.openLoginModal();
            return;
          }
          setOpen((v) => !v);
        }}
      >
        <BookmarkPlus className="h-4 w-4" />
        Lưu vào kệ / Bộ sưu tập
      </Button>
      {open && data?.data?.items && (
        <div className="absolute left-0 top-11 z-30 w-60 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
          {data.data.items.length === 0 ? (
            <p className="p-2 text-xs text-slate-500">Chưa có bộ sưu tập nào.</p>
          ) : (
            data.data.items.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => handleToggle(col.slug, col.name)}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 cursor-pointer"
              >
                <span className="truncate">{col.name}</span>
                <span className="text-xs text-slate-400">{col.books_count}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
});
