import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/score", label: "Score a post" },
  { href: "/trending", label: "Viral now" },
  { href: "/tracked", label: "Tracked" },
  { href: "/algorithm", label: "How it works" },
];

export default function Nav() {
  return (
    <nav className="flex flex-wrap items-center gap-4 px-6 py-4 border-b border-[#26262b]">
      <Link href="/" className="font-bold text-lg tracking-tight">
        Virality<span className="text-[#4f8cff]">X</span>
      </Link>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="text-sm text-[#9a9aa3] hover:text-white transition-colors">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
