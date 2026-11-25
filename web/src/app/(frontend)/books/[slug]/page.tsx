import { Suspense } from "react";
import { BookDetailPage } from "@frontend/BookDetailPage";

async function BookDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookDetailPage slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-400">Đang tải...</div>}>
      <BookDetailContent params={params} />
    </Suspense>
  );
}
