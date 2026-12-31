import { notFound } from "next/navigation";

import { getSong } from "@/content";
import { TrainingScreen } from "@/features/training";

export default async function TrainPage({ params }: PageProps<"/train/[songId]">) {
  const { songId } = await params;
  if (!getSong(songId)) notFound();
  return (
    <div className="mx-auto w-full max-w-2xl">
      <TrainingScreen songId={songId} />
    </div>
  );
}
