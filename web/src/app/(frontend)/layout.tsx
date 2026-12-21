import Link from "next/link";
import { Navbar } from "@frontend/Navbar/Navbar";

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#242424]">
      <Navbar />
      <main className="flex-1 w-full">{children}</main>
      <footer className="border-t border-[#F2F2F2] bg-white">
        <div className="mx-auto flex max-w-[1192px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-[#6B6B6B]">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-serif text-base font-bold text-[#242424]">
              OBook
            </Link>
            <span>·</span>
            <span>Không gian đọc, viết review & chia sẻ sách</span>
          </div>
          <nav className="flex items-center gap-5">
            <Link href="/" className="hover:text-[#242424] transition-colors">
              Khám phá
            </Link>
            <Link href="/feeds" className="hover:text-[#242424] transition-colors">
              Bảng tin
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
