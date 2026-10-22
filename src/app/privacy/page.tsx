import type { Metadata } from "next";
import Link from "next/link";
import { translations } from "@/utils/translations";

export const metadata: Metadata = {
  title: "プライバシーポリシー | PomoTM",
  description: "PomoTMのプライバシーポリシーです。",
};

export default function PrivacyPolicyPage() {
  const policy = translations.ja.legal.privacy;

  return (
    <main className="h-[100dvh] overflow-y-auto bg-zinc-950 px-4 py-10 text-zinc-100 sm:px-6 sm:py-14 lg:px-8">
      <article className="mx-auto mb-12 w-full max-w-3xl rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/30 sm:p-10">
        <header className="border-b border-zinc-800 pb-6">
          <p className="text-sm font-semibold tracking-[0.2em] text-red-500">
            TOMATO FOCUS
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {policy.title}
          </h1>
          <p className="mt-4 text-sm leading-7 text-zinc-400">
            {policy.introduction}
          </p>
          <p className="mt-2 text-xs leading-6 text-zinc-500">
            最終更新: {policy.updatedAt}
          </p>
        </header>

        <div className="space-y-10 py-8 text-sm leading-8 text-zinc-300 sm:text-base">
          {policy.sections.map((section, index) => {
            const headingId = `privacy-section-${index + 1}`;
            return (
              <section key={section.title} aria-labelledby={headingId}>
                <h2
                  id={headingId}
                  className="text-xl font-bold text-white sm:text-2xl"
                >
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            );
          })}

          <section aria-labelledby="google-policy-heading">
            <h2
              id="google-policy-heading"
              className="text-xl font-bold text-white sm:text-2xl"
            >
              外部ポリシー
            </h2>
            <p className="mt-4">
              Googleによる広告関連データとCookieの取扱い、および広告のパーソナライズ設定については、
              <a
                href="https://policies.google.com/technologies/ads?hl=ja"
                target="_blank"
                rel="noopener noreferrer"
                className="mx-1 font-semibold text-red-400 underline decoration-red-400/40 underline-offset-4 transition-colors hover:text-red-300"
              >
                Googleの広告ポリシー
              </a>
              をご確認ください。
            </p>
            <p className="mt-4">
              Google Analyticsを含むGoogleサービスへの情報送信とGoogleによる利用については、
              <a
                href="https://policies.google.com/technologies/partner-sites?hl=ja"
                target="_blank"
                rel="noopener noreferrer"
                className="mx-1 font-semibold text-red-400 underline decoration-red-400/40 underline-offset-4 transition-colors hover:text-red-300"
              >
                Googleサービスを使用するサイトやアプリから収集した情報の利用
              </a>
              をご確認ください。Google Analyticsによる計測を制限する場合は、
              <a
                href="https://tools.google.com/dlpage/gaoptout?hl=ja"
                target="_blank"
                rel="noopener noreferrer"
                className="mx-1 font-semibold text-red-400 underline decoration-red-400/40 underline-offset-4 transition-colors hover:text-red-300"
              >
                Google Analyticsオプトアウトアドオン
              </a>
              も利用できます。
            </p>
          </section>

          <section aria-labelledby="disclaimer-heading">
            <h2
              id="disclaimer-heading"
              className="text-xl font-bold text-white sm:text-2xl"
            >
              免責事項
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                当サイトでは、掲載する情報の正確性・安全性について十分に配慮していますが、その完全性や最新性を保証するものではありません。
              </p>
              <p>
                当サイトの情報を利用したこと、または当サイトから移動したリンク先で生じた損害・トラブルについて、当サイトは一切の責任を負いかねます。あらかじめご了承ください。
              </p>
            </div>
          </section>
        </div>

        <nav className="border-t border-zinc-800 pt-6" aria-label="ページナビゲーション">
          <Link
            href="/"
            className="inline-flex items-center rounded-full bg-red-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900"
          >
            トップページへ戻る
          </Link>
        </nav>
      </article>
    </main>
  );
}
