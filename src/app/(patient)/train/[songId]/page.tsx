import { notFound } from "next/navigation";

import { getSong } from "@/content";
import { TrainingScreen } from "@/features/training";

export default async function TrainPage({
  params,
  searchParams,
}: PageProps<"/train/[songId]">) {
  const { songId } = await params;
  const { quest } = await searchParams;
  if (!getSong(songId)) notFound();
  return (
    <div className="mx-auto w-full max-w-2xl">
      <TrainingScreen
        songId={songId}
        questId={typeof quest === "string" ? quest : undefined}
      />
    </div>
  );
}
