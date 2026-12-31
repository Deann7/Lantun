import { notFound } from "next/navigation";
import { z } from "zod";

import { ContentDetail } from "@/features/community";

const slugSchema = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export default async function KomunitasContentPage({
  params,
}: PageProps<"/komunitas/baca/[slug]">) {
  const { slug } = await params;
  if (!slugSchema.safeParse(slug).success) notFound();
  return <ContentDetail slug={slug} />;
}
