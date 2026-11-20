import type { Metadata } from "next";

import { LegalDocumentPage } from "@/components/LegalDocumentPage";

export const metadata: Metadata = {
  title: "Privacy Policy | PomoTM",
  description: "Read the PomoTM Privacy Policy.",
};

export default function PrivacyPolicyPage() {
  return <LegalDocumentPage document="privacy" />;
}
