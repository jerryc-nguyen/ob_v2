import { Suspense } from "react";
import { ReviewBookPage } from "@frontend/ReviewBookPage";

async function ReviewBookContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ReviewBookPage slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-400">Đang tải...</div>}>
      <ReviewBookContent params={params} />
    </Suspense>
  );
}
