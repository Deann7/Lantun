import { notFound } from "next/navigation";

import { getPhrase } from "@/content";
import { TrainingScreen } from "@/features/training";

export default async function RhythmPage({
  params,
  searchParams,
}: PageProps<"/rhythm/[phraseId]">) {
  const { phraseId } = await params;
  const { quest } = await searchParams;
  if (!getPhrase(phraseId)) notFound();
  return (
    <div className="mx-auto w-full max-w-2xl">
      <TrainingScreen
        phraseId={phraseId}
        questId={typeof quest === "string" ? quest : undefined}
      />
    </div>
  );
}
