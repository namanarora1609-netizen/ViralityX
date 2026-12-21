import type { Metadata, Viewport } from "next";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViralityX — find out what's going viral and why",
  description:
    "An open, honest reconstruction of X's published recommendation algorithm: explainers, a virality scorer, and a live viral tracker.",
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased tracking-tight">
        <Nav />
        <main className="max-w-5xl mx-auto px-5 md:px-8 py-8 pb-24 md:pb-8">{children}</main>
        <footer className="max-w-5xl mx-auto px-5 md:px-8 py-8 text-xs text-[var(--faint)] border-t border-[var(--border)] mt-12 mb-16 md:mb-0">
          ViralityX is an independent open-source project. It is not affiliated with X Corp.
          Algorithm facts are cited to the open-source repos (twitter/the-algorithm,
          twitter/the-algorithm-ml) and X&apos;s 2023 engineering blog.
        </footer>
      </body>
    </html>
  );
}
