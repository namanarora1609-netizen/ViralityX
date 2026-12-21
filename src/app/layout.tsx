import type { Metadata } from "next";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViralityX — find out what's going viral and why",
  description:
    "An open, honest reconstruction of X's published recommendation algorithm: explainers, a virality scorer, and a live viral tracker.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Nav />
        <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
        <footer className="max-w-5xl mx-auto px-6 py-8 text-xs text-[#6a6a72] border-t border-[#26262b] mt-12">
          ViralityX is an independent open-source project. It is not affiliated with X Corp.
          Algorithm facts are cited to the open-source repos (twitter/the-algorithm,
          twitter/the-algorithm-ml) and X&apos;s 2023 engineering blog.
        </footer>
      </body>
    </html>
  );
}
