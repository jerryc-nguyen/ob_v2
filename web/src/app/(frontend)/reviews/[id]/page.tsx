import { Suspense } from "react";
import { ReviewDetailPage } from "@frontend/ReviewDetailPage";

async function ReviewDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewDetailPage id={Number(id)} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#6B6B6B]">Đang tải bài viết...</div>}>
      <ReviewDetailContent params={params} />
    </Suspense>
  );
}
