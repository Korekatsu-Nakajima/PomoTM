"use client";

import Link from "next/link";

import { useStoredLanguage } from "@/hooks/useStoredLanguage";
import { translations } from "@/utils/translations";

type LegalDocumentPageProps = {
  document: "privacy" | "terms";
};

const externalLinkClassName = "mx-1 font-semibold text-red-400 underline decoration-red-400/40 underline-offset-4 transition-colors hover:text-red-300";

export function LegalDocumentPage({ document }: LegalDocumentPageProps) {
  const language = useStoredLanguage();
  const legal = translations[language].legal;
  const content = legal[document];
  const isPrivacy = document === "privacy";

  return (
    <main className="h-[100dvh] overflow-y-auto bg-zinc-950 px-4 py-10 text-zinc-100 sm:px-6 sm:py-14 lg:px-8">
      <article className="mx-auto mb-12 w-full max-w-3xl rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/30 sm:p-10">
        <header className="border-b border-zinc-800 pb-6">
          <p className="text-sm font-semibold tracking-[0.2em] text-red-500">POMOTM</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {content.title}
          </h1>
          <p className="mt-4 text-sm leading-7 text-zinc-400">
            {content.introduction}
          </p>
          <p className="mt-3 text-xs text-zinc-500 sm:text-sm">
            {legal.updatedLabel}: {content.updatedAt}
          </p>
        </header>

        <div className="space-y-10 py-8 text-sm leading-8 text-zinc-300 sm:text-base">
          {content.sections.map((section, sectionIndex) => {
            const headingId = `${document}-section-${sectionIndex + 1}`;
            return (
              <section key={headingId} aria-labelledby={headingId}>
                <h2 id={headingId} className="text-xl font-bold text-white sm:text-2xl">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph, paragraphIndex) => (
                    <p key={`${headingId}-paragraph-${paragraphIndex + 1}`}>{paragraph}</p>
                  ))}
                </div>
              </section>
            );
          })}

          {isPrivacy && (
            <>
              <section aria-labelledby="google-policy-heading">
                <h2 id="google-policy-heading" className="text-xl font-bold text-white sm:text-2xl">
                  {legal.externalPolicyTitle}
                </h2>
                <p className="mt-4">
                  {legal.googleAdsPolicyPrefix}
                  <a href={`https://policies.google.com/technologies/ads?hl=${language}`} target="_blank" rel="noopener noreferrer" className={externalLinkClassName}>
                    {legal.googleAdsPolicyLink}
                  </a>
                  {legal.googleAdsPolicySuffix}
                </p>
                <p className="mt-4">
                  {legal.googleServicesPrefix}
                  <a href={`https://policies.google.com/technologies/partner-sites?hl=${language}`} target="_blank" rel="noopener noreferrer" className={externalLinkClassName}>
                    {legal.googleServicesLink}
                  </a>
                  {legal.googleServicesMiddle}
                  <a href={`https://tools.google.com/dlpage/gaoptout?hl=${language}`} target="_blank" rel="noopener noreferrer" className={externalLinkClassName}>
                    {legal.analyticsOptOutLink}
                  </a>
                  {legal.googleServicesSuffix}
                </p>
              </section>

              <section aria-labelledby="disclaimer-heading">
                <h2 id="disclaimer-heading" className="text-xl font-bold text-white sm:text-2xl">
                  {legal.disclaimerTitle}
                </h2>
                <div className="mt-4 space-y-4">
                  {legal.disclaimerParagraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>

        <nav className="border-t border-zinc-800 pt-6" aria-label={legal.navigationLabel}>
          <Link
            href="/"
            className="inline-flex items-center rounded-full bg-red-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900"
          >
            {legal.backToHome}
          </Link>
        </nav>
      </article>
    </main>
  );
}
