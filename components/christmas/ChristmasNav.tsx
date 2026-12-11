"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const CHRISTMAS_PAGES = [
  { href: "/christmas", label: "Overview" },
  { href: "/christmas/gift", label: "What's inside" },
  { href: "/christmas/how-it-works", label: "How it works" },
  { href: "/christmas/book", label: "Book now" },
] as const;

// Tab bar shared by the Christmas pages. Stays at the top while scrolling.
export default function ChristmasNav() {
  const path = usePathname();
  if (path === "/christmas/thank-you") return null;

  return (
    <nav aria-label="Christmas & New Year gift pages" className="sticky top-0 z-30 border-b border-line bg-linen/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-3 sm:gap-2 sm:px-10">
        <span className="mr-2 hidden shrink-0 font-mono text-xs uppercase tracking-widest text-slate md:inline">
          🎄 Christmas &amp; New Year
        </span>
        {CHRISTMAS_PAGES.map((p) => {
          const active = path === p.href;
          const book = p.href === "/christmas/book";
          return (
            <Link
              key={p.href}
              href={p.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm transition-colors ${
                active
                  ? "bg-ink text-paper"
                  : book
                    ? "bg-marigold text-ink hover:bg-marigold-deep"
                    : "text-slate hover:bg-paper hover:text-ink"
              } ${book ? "sm:ml-auto" : ""}`}
            >
              {p.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** "Next: …" link at the bottom of each Christmas page. */
export function NextStep({ current }: { current: string }) {
  const i = CHRISTMAS_PAGES.findIndex((p) => p.href === current);
  const prev = i > 0 ? CHRISTMAS_PAGES[i - 1] : null;
  const next = i >= 0 && i < CHRISTMAS_PAGES.length - 1 ? CHRISTMAS_PAGES[i + 1] : null;
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-t border-line px-6 py-8 sm:px-10">
      {prev ? (
        <Link href={prev.href} className="text-sm font-semibold text-slate hover:text-ink">
          ← {prev.label}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link
          href={next.href}
          className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper transition-all duration-200 hover:-translate-y-0.5"
        >
          Next: {next.label} →
        </Link>
      )}
    </div>
  );
}
