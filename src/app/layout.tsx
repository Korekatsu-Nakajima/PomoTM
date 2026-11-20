import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import "./globals.css";

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const isGoogleAnalyticsConfigured =
  typeof gaMeasurementId === "string" && /^G-[A-Z0-9]+$/.test(gaMeasurementId);

export const metadata: Metadata = {
  title: "PomoTM — Gamified Pomodoro Study Timer",
  description: "Stay focused with a Pomodoro study timer where tomatoes pile up as you work. Build a study streak, review your progress, and make focus sessions more fun.",
  keywords: [
    "Pomodoro timer",
    "study timer",
    "focus timer",
    "gamified study timer",
    "online Pomodoro timer",
    "tomato timer",
    "productivity timer",
    "ポモドーロタイマー",
    "勉強タイマー",
  ],
  openGraph: {
    title: "PomoTM — Gamified Pomodoro Study Timer",
    description: "Stay focused while tomatoes pile up. Make study sessions more fun with a playful Pomodoro timer.",
    type: "website",
    locale: "en_US",
    alternateLocale: "ja_JP",
    siteName: "PomoTM",
  },
  twitter: {
    card: "summary_large_image",
    title: "PomoTM — Gamified Pomodoro Study Timer",
    description: "Stay focused while tomatoes pile up with a playful Pomodoro study timer.",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/icons/192TMicon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/512TMicon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/icons/180TMicon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PomoTM",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        {children}
        <PWAInstallPrompt />
        {isGoogleAnalyticsConfigured && (
          <>
            <Script
              id="pomotm-google-analytics"
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            />
            <Script id="pomotm-google-analytics-config" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaMeasurementId}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
