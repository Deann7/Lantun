import { notFound } from "next/navigation";
import { z } from "zod";

import { PostDetail } from "@/features/community";

export default async function KomunitasPostPage({
  params,
}: PageProps<"/komunitas/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <PostDetail id={id} />;
}
