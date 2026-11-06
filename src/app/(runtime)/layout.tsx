import type { ReactNode } from "react";
import { StudyRuntimeProvider } from "@/components/StudyRuntime";

export default function RuntimeLayout({
  children,
  study,
}: {
  children: ReactNode;
  study: ReactNode;
}) {
  return <StudyRuntimeProvider study={study}>{children}</StudyRuntimeProvider>;
}
