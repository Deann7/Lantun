import { notFound } from "next/navigation";
import { z } from "zod";

import { PatientDetail } from "@/features/therapist";

export default async function PatientPage({
  params,
}: PageProps<"/therapist/patients/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <PatientDetail patientId={id} />;
}
