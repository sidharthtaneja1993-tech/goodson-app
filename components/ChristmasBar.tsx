"use client";

import Link from "next/link";
import { openGiftDates, GIFT_PRICE_USD } from "@/lib/christmas";

// Festive announcement bar at the very top of the homepage, pointing to
// goodson.in/christmas. Disappears by itself once the last booking date passes.
export default function ChristmasBar() {
  if (!openGiftDates().length) return null;
  return (
    <Link
      href="/christmas"
      className="group flex items-center justify-center gap-2.5 bg-alert px-4 py-2.5 text-center text-xs text-paper sm:text-sm"
    >
      <span aria-hidden="true">🎄🎆</span>
      <span>
        <span className="font-semibold">Can&apos;t be home this Christmas or New Year?</span>
        <span className="hidden sm:inline"> We&apos;ll deliver a bouquet, cake &amp; your card to your parents. ${GIFT_PRICE_USD}.</span>
        <span className="sm:hidden"> Gift for your parents, ${GIFT_PRICE_USD}</span>
      </span>
      <span className="shrink-0 underline underline-offset-4 group-hover:text-marigold">Book →</span>
    </Link>
  );
}
