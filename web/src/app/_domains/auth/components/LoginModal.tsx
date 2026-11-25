"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { toast } from "sonner";
import { Dialog, DialogHeader, DialogTitle } from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { Button } from "@components/ui/button";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "../stores/authStore";

export const LoginModal = observer(function LoginModal() {
  const rootStore = useRootStore();
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      const res = await authStore.devLogin(email.trim(), name.trim() || undefined);
      if (res.status) {
        toast.success("Đăng nhập thành công!");
        rootStore.closeLoginModal();
      } else {
        toast.error(res.message || "Không thể đăng nhập");
      }
    } catch {
      toast.error("Lỗi kết nối đến server");
    }
  };

  return (
    <Dialog open={rootStore.isLoginModalOpen} onOpenChange={(open) => !open && rootStore.closeLoginModal()}>
      <DialogHeader>
        <DialogTitle>Đăng nhập vào OBook</DialogTitle>
        <p className="text-sm text-slate-500">
          Nhập email tài khoản OBook cũ hoặc tạo tài khoản mới để tiếp tục.
        </p>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
          <Input
            type="email"
            placeholder="reader@obook.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Tên hiển thị (tuỳ chọn)</label>
          <Input
            type="text"
            placeholder="Nguyễn Văn A"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={authStore.loading}>
          {authStore.loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </Button>
      </form>
    </Dialog>
  );
});
