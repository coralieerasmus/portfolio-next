"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The header on every page: the black star (home) on the left, the menu on
// the right. It stays fixed at the top while you scroll, so every page has
// the same frame. At the top of a page it's see-through; once you scroll it
// gets the page's own background colour (--page-bg) so text slides under it.

const STAR =
  "50.0,4.0 61.2,36.6 95.7,37.2 68.1,57.9 78.2,90.8 50.0,71.0 21.8,90.8 31.9,57.9 4.3,37.2 38.8,36.6";

const LINKS = [
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "This is me" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[140] pt-[env(safe-area-inset-top,0px)] transition-colors duration-300 ${
        scrolled ? "bg-[var(--page-bg)]" : "bg-transparent"
      }`}
    >
      <div className="flex h-14 items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          aria-label="Home"
          data-cursor="home"
          className="group block size-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
        >
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="size-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] group-hover:rotate-[72deg] motion-reduce:transition-none"
          >
            <polygon points={STAR} fill="currentColor" />
          </svg>
        </Link>

        <nav aria-label="Main" className="flex gap-6 text-[14px] tracking-[-0.01em]">
          {LINKS.map((l) => {
            const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(`${l.href}/`));
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`underline-offset-[4px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${
                  active ? "underline" : ""
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
