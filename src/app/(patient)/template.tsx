import type { ReactNode } from "react";

export default function PatientTemplate({ children }: { children: ReactNode }) {
  return <div className="animate-rise">{children}</div>;
}
