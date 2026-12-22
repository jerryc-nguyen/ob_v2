"use client";

import * as React from "react";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { Button } from "@components/ui/button";
import { useAppStore } from "@shared/stores/appStore";
import { useAuthStore } from "../stores/authStore";

const HAS_GOOGLE_CLIENT_ID = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

export function LoginModal() {
  const isLoginModalOpen = useAppStore((s) => s.isLoginModalOpen);
  const loading = useAuthStore((s) => s.loading);
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      toast.error("Không nhận được mã xác thực từ Google");
      return;
    }
    try {
      const res = await useAuthStore.getState().oauthLogin({
        provider: "google_oauth2",
        id_token: idToken,
      });
      if (res.status) {
        toast.success("Đăng nhập thành công!");
        useAppStore.getState().closeLoginModal();
      } else {
        toast.error(res.message || "Không thể đăng nhập bằng Google");
      }
    } catch {
      toast.error("Lỗi kết nối đến server");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      const res = await useAuthStore.getState().devLogin(email.trim(), name.trim() || undefined);
      if (res.status) {
        toast.success("Đăng nhập thành công!");
        useAppStore.getState().closeLoginModal();
      } else {
        toast.error(res.message || "Không thể đăng nhập");
      }
    } catch {
      toast.error("Lỗi kết nối đến server");
    }
  };

  return (
    <Dialog
      open={isLoginModalOpen}
      onOpenChange={(open) => !open && useAppStore.getState().closeLoginModal()}
    >
      <DialogContent>
        <DialogHeader className="text-center">
          <DialogTitle>Chào mừng trở lại.</DialogTitle>
          <DialogDescription>
            Đăng nhập tài khoản OBook của bạn để tiếp tục đọc, lưu sách và viết review.
          </DialogDescription>
        </DialogHeader>

        {HAS_GOOGLE_CLIENT_ID && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error("Đăng nhập Google thất bại")}
                width="320"
                text="signin_with"
                shape="pill"
              />
            </div>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E6E6E6]" />
              <span className="mx-3 flex-shrink text-xs text-[#6B6B6B]">hoặc</span>
              <div className="flex-grow border-t border-[#E6E6E6]" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#242424]">Email</label>
            <Input
              type="email"
              placeholder="reader@obook.vn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#242424]">
              Tên hiển thị (tuỳ chọn)
            </label>
            <Input
              type="text"
              placeholder="Nguyễn Văn A"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Button type="submit" variant="dark" size="lg" className="w-full" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Tiếp tục với Email"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
