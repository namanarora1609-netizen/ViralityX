"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Home", icon: "M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" },
  { href: "/score", label: "Score", icon: "M12 3v2m0 14v2m9-9h-2M5 12H3m14.5-6.5-1.4 1.4M7.9 16.1l-1.4 1.4m11 0-1.4-1.4M7.9 7.9 6.5 6.5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0" },
  { href: "/trending", label: "Viral", icon: "M12 2s1 4-2 7c-2.2 2.2-3 3.9-3 6a5 5 0 0 0 10 0c0-1.5-.5-2.7-1.5-4-.4 1.2-1 1.8-2 2.5.5-2.5 0-4.5-1.5-6.5-.5 1.5-1.2 2.3-2 3" },
  { href: "/algorithm", label: "Learn", icon: "M4 19V5a1 1 0 0 1 1-1h5a3 3 0 0 1 3 3 3 3 0 0 1 3-3h4a1 1 0 0 1 1 1v14h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2z" },
  { href: "/settings", label: "AI", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6m7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2" },
];

export default function Nav() {
  const pathname = usePathname();
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      {/* Desktop top bar */}
      <header className="hidden md:flex items-center gap-8 px-8 py-5 border-b border-[var(--border)] sticky top-0 z-40 bg-[rgba(5,5,5,0.8)] backdrop-blur-lg">
        <Link href="/" className="font-bold text-lg tracking-tight">
          Virality<span className="text-[var(--accent)]">X</span>
        </Link>
        <nav className="flex gap-6">
          {tabs.slice(0, 5).map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`text-sm transition-colors ${isActive(t.href) ? "text-[var(--text)] font-medium" : "text-[var(--muted)] hover:text-[var(--text)]"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <span className="ml-auto chip">open algorithm research</span>
      </header>

      {/* Mobile bottom tabs */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[rgba(5,5,5,0.9)] backdrop-blur-lg">
        <div className="grid grid-cols-5">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] transition-colors ${isActive(t.href) ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d={t.icon} />
              </svg>
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
