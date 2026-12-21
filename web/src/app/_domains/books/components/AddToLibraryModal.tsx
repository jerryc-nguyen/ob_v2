"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { Textarea } from "@components/ui/textarea";
import { Button } from "@components/ui/button";
import { booksApi } from "../apis";

export function AddToLibraryModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = React.useState("");
  const [author, setAuthor] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const res = await booksApi.addMyBook({
        name: name.trim(),
        author: author.trim() || undefined,
        description: description.trim() || undefined,
      });
      if (res.status) {
        toast.success("Đã thêm sách vào thư viện!");
        queryClient.invalidateQueries({ queryKey: ["user-books"] });
        queryClient.invalidateQueries({ queryKey: ["books"] });
        setName("");
        setAuthor("");
        setDescription("");
        onOpenChange(false);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Không thể thêm sách");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm sách vào thư viện</DialogTitle>
          <DialogDescription>
            Lưu đầu sách bạn đang đọc hoặc muốn viết review vào kệ cá nhân.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#242424]">Tên sách *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="VD: Nhà Giả Kim"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#242424]">Tác giả</label>
            <Input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="VD: Paulo Coelho"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#242424]">
              Ghi chú / Mô tả
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cảm nhận ngắn hoặc ghi chú về cuốn sách của bạn..."
            />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Đang lưu..." : "Lưu vào thư viện"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
