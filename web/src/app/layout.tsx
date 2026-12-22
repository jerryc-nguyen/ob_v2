import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { StoreProvider } from "@shared/stores/StoreProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OBook — Nơi những trang sách hóa thành câu chuyện",
  description:
    "Khám phá sách hay, lưu thư viện cá nhân, đọc và viết review sách chuyên sâu theo phong cách biên tập tinh gọn.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.variable} ${lora.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-[#242424] font-sans flex flex-col selection:bg-[#F7F4ED] selection:text-[#242424]">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
