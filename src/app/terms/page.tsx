import type { Metadata } from "next";

import { LegalDocumentPage } from "@/components/LegalDocumentPage";

export const metadata: Metadata = {
  title: "Terms of Service | PomoTM",
  description: "Read the PomoTM Terms of Service.",
};

export default function TermsPage() {
  return <LegalDocumentPage document="terms" />;
}
