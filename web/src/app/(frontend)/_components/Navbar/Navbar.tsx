"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PenLine } from "lucide-react";
import { Button } from "@components/ui/button";
import { Avatar } from "@components/ui/avatar";
import { useAppStore } from "@shared/stores/appStore";
import { useAuthStore, LoginModal } from "@domain/auth";
import { SearchBar } from "@domain/search";
import { cn } from "@shared/utils/cn";

function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="hidden md:flex items-center gap-6 text-sm text-[#6B6B6B]">
      <Link
        href="/"
        className={cn(
          "transition-colors hover:text-[#242424]",
          pathname === "/" && "text-[#242424] font-medium"
        )}
      >
        Khám phá
      </Link>
      <Link
        href="/feeds"
        className={cn(
          "transition-colors hover:text-[#242424]",
          pathname === "/feeds" && "text-[#242424] font-medium"
        )}
      >
        Bảng tin
      </Link>
    </nav>
  );
}

function NavLinksFallback() {
  return (
    <nav className="hidden md:flex items-center gap-6 text-sm text-[#6B6B6B]">
      <Link href="/" className="transition-colors hover:text-[#242424]">
        Khám phá
      </Link>
      <Link href="/feeds" className="transition-colors hover:text-[#242424]">
        Bảng tin
      </Link>
    </nav>
  );
}

export function Navbar() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.currentUser);

  React.useEffect(() => {
    useAuthStore.getState().hydrate();
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#F2F2F2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1192px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-5 min-w-0 flex-1">
            <Link
              href="/"
              className="shrink-0 font-serif text-2xl font-bold tracking-tight text-[#242424]"
            >
              OBook
            </Link>
            <div className="hidden sm:block w-full max-w-[260px] md:max-w-[300px]">
              <SearchBar />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <React.Suspense fallback={<NavLinksFallback />}>
              <NavLinks />
            </React.Suspense>

            {isAuthenticated && currentUser ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/feeds"
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm text-[#6B6B6B] hover:text-[#242424] transition-colors"
                >
                  <PenLine className="h-4 w-4" />
                  <span>Viết</span>
                </Link>
                <Link
                  href={`/users/${currentUser.slug}`}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm transition-colors hover:bg-[#F2F2F2]"
                >
                  <Avatar
                    src={currentUser.avatar_url}
                    fallback={currentUser.name}
                    className="h-8 w-8"
                  />
                  <span className="hidden lg:inline max-w-[120px] truncate text-sm text-[#242424]">
                    {currentUser.name}
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => useAuthStore.getState().logout()}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="h-8 w-8"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => useAppStore.getState().openLoginModal()}
                  className="hidden sm:inline-flex text-sm font-normal"
                >
                  Đăng nhập
                </Button>
                <Button variant="dark" size="sm" onClick={() => useAppStore.getState().openLoginModal()} className="px-4">
                  Bắt đầu đọc
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile compact search bar */}
        <div className="border-t border-[#F2F2F2] px-4 py-2 sm:hidden">
          <SearchBar />
        </div>
      </header>
      <LoginModal />
    </>
  );
}
