// Settings for the festive gift delivery offer at goodson.in/christmas.
// Safe to import in both the browser and the server (no secrets here).
// Change the price, dates or daily limit here and the page, the checkout
// and the emails all follow.

export const GIFT_PRICE_USD = 35;

/** Most deliveries we can do on one day. Further bookings for that day are refused. */
export const GIFT_DAILY_CAP = 25;

export type GiftDate = {
  date: string;   // YYYY-MM-DD (India time)
  label: string;  // shown on the page
  bookBy: string; // last moment to book, India time (ISO with +05:30)
};

export const GIFT_DATES: GiftDate[] = [
  { date: "2026-12-24", label: "Thu, 24 Dec · Christmas Eve", bookBy: "2026-12-22T23:59:59+05:30" },
  { date: "2026-12-25", label: "Fri, 25 Dec · Christmas Day", bookBy: "2026-12-22T23:59:59+05:30" },
  { date: "2026-12-31", label: "Thu, 31 Dec · New Year's Eve", bookBy: "2026-12-29T23:59:59+05:30" },
  { date: "2027-01-01", label: "Fri, 1 Jan · New Year's Day", bookBy: "2026-12-29T23:59:59+05:30" },
];

/** "Christmas" for 24–25 Dec, "New Year" for 31 Dec – 1 Jan. */
export function giftOccasion(date: string): "Christmas" | "New Year" {
  return date >= "2026-12-31" ? "New Year" : "Christmas";
}

export const GIFT_SLOTS = {
  morning: "Morning (10am – 1pm)",
  evening: "Evening (4pm – 8pm)",
} as const;
export type GiftSlot = keyof typeof GIFT_SLOTS;

export const GIFT_CHOICES = {
  cake_egg: "Plum cake",
  cake_eggless: "Plum cake (eggless)",
  gift_pack: "Gift pack instead of cake",
} as const;
export type GiftChoice = keyof typeof GIFT_CHOICES;

export const CARD_MESSAGE_MAX = 300;

/** Dates that can still be booked right now. */
export function openGiftDates(now: Date = new Date()) {
  return GIFT_DATES.filter((d) => now.getTime() <= new Date(d.bookBy).getTime());
}

export function giftDateLabel(date: string) {
  return GIFT_DATES.find((d) => d.date === date)?.label ?? date;
}
