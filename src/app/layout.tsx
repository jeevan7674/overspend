import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted (OFL licences in src/fonts) so there is no third-party font request.
const display = localFont({
  src: "../fonts/bricolage-grotesque-latin-wght-normal.woff2",
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
});

const text = localFont({
  src: "../fonts/public-sans-latin-wght-normal.woff2",
  variable: "--font-text",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Overspend: find out what your LLM API bill should cost",
  description:
    "A free audit of your LLM API bill: cheaper models that meet your quality bar, prompt caching, batch pricing and routing, with every price linked to its source.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add attributes to <body> before React loads. Only affects <body>'s own attributes. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
