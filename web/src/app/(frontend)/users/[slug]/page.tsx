import { Suspense } from "react";
import { ProfilePage } from "@frontend/ProfilePage";

async function ProfileContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProfilePage slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-400">Đang tải...</div>}>
      <ProfileContent params={params} />
    </Suspense>
  );
}
