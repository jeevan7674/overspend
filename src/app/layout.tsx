import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Overspend: find out what your LLM API bill should cost",
  description:
    "A free calculator that shows which cheaper models, caching, batch pricing and routing would cut your LLM API bill.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add attributes to <body> before React loads. Only affects <body>'s own attributes. */}
      <body
        className="flex min-h-full flex-col bg-white font-sans text-zinc-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
