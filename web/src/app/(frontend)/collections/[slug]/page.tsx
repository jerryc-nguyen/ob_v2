import { Suspense } from "react";
import { CollectionDetailPage } from "@frontend/CollectionDetailPage";

async function CollectionDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CollectionDetailPage slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-400">Đang tải...</div>}>
      <CollectionDetailContent params={params} />
    </Suspense>
  );
}
