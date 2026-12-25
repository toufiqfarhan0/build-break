import type { Metadata } from "next";
import Script from "next/script";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "kefi — Calm meeting notes without a bot",
  description:
    "Bot-free AI meeting notes in 32 languages with Proof-by-Quote verification. Hosted on Convex and powered by AssemblyAI, Firecrawl, and Sentry.",
  icons: {
    icon: "data:,",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${instrument.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-bg text-ink antialiased" suppressHydrationWarning>
        <Script id="kefi-theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('kefi-theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`}
        </Script>
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
