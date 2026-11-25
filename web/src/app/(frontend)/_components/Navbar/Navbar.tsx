"use client";

import * as React from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { BookOpen, LogOut, User } from "lucide-react";
import { Button } from "@components/ui/button";
import { Avatar } from "@components/ui/avatar";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore, LoginModal } from "@domain/auth";
import { SearchBar } from "@domain/search";

export const Navbar = observer(function Navbar() {
  const rootStore = useRootStore();

  React.useEffect(() => {
    authStore.hydrate();
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold text-emerald-700">
              <BookOpen className="h-5 w-5" />
              <span>OBook</span>
            </Link>
            <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-emerald-700">Sách</Link>
              <Link href="/feeds" className="hover:text-emerald-700">Feeds</Link>
            </nav>
          </div>

          <div className="flex-1 max-w-md">
            <SearchBar />
          </div>

          <div className="flex items-center gap-2">
            {authStore.isAuthenticated && authStore.currentUser ? (
              <>
                <Link
                  href={`/users/${authStore.currentUser.slug}`}
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm hover:bg-slate-50"
                >
                  <Avatar
                    src={authStore.currentUser.avatar_url}
                    fallback={authStore.currentUser.name}
                    className="h-7 w-7"
                  />
                  <span className="hidden sm:inline font-medium text-slate-800">
                    {authStore.currentUser.name}
                  </span>
                </Link>
                <Button variant="ghost" size="icon" onClick={authStore.logout} title="Đăng xuất">
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={rootStore.openLoginModal}>
                <User className="h-4 w-4" />
                Đăng nhập
              </Button>
            )}
          </div>
        </div>
      </header>
      <LoginModal />
    </>
  );
});
