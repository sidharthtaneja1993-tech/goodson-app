"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trackLead, trackPurchase } from "@/lib/analytics";
import { whatsappLink } from "@/lib/whatsapp";
import {
  CARD_MESSAGE_MAX,
  GIFT_CHOICES,
  GIFT_PRICE_USD,
  GIFT_SLOTS,
  giftOccasion,
  openGiftDates,
  type GiftChoice,
  type GiftSlot,
} from "@/lib/christmas";

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Shrinks the photo in the browser (max 1600px, JPEG) so uploads are quick and under the size limit. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    if (!blob) throw new Error("could not convert photo");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const EMPTY = {
  senderName: "",
  senderEmail: "",
  senderPhone: "",
  recipientNames: "",
  recipientPhone: "",
  address: "",
  pincode: "",
  date: "",
  slot: "" as GiftSlot | "",
  gift: "cake_egg" as GiftChoice,
  cardMessage: "",
  notes: "",
};

export default function BookingForm() {
  const router = useRouter();
  const dates = useMemo(() => openGiftDates(), []);
  const [f, setF] = useState(EMPTY);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [pinStatus, setPinStatus] = useState<"idle" | "checking" | "ok" | "no">("idle");
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "submitting" | "paying">("idle");
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setF((p) => ({ ...p, [k]: v }));

  async function checkPin(pin: string) {
    if (!/^\d{6}$/.test(pin)) return setPinStatus("idle");
    setPinStatus("checking");
    try {
      const r = await fetch(`/api/pin-check?pincode=${pin}`);
      const d = await r.json();
      setPinStatus(d.covered ? "ok" : "no");
    } catch {
      setPinStatus("idle");
    }
  }

  async function onPhoto(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose a photo (JPG or PNG).");
    setPhotoBusy(true);
    try {
      const small = await shrinkPhoto(file);
      setPhoto(small);
      setPhotoPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(small);
      });
    } catch {
      setError("We couldn't read that photo. Try another one, or send it to us on WhatsApp after booking.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pinStatus === "no") return setError("Sorry, we don't deliver to that PIN code yet.");
    if (!f.date) return setError("Please choose a delivery date.");
    if (!f.slot) return setError("Please choose a delivery time.");
    if (!agree) return setError("Please accept the Terms to continue.");

    setState("submitting");
    trackLead({ value: GIFT_PRICE_USD });

    const body = new FormData();
    Object.entries(f).forEach(([k, v]) => body.append(k, String(v)));
    if (photo) body.append("photo", photo, "photo.jpg");

    try {
      const res = await fetch("/api/christmas/order", { method: "POST", body });
      const order = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("idle");
        return setError(order?.error || "Something went wrong. Please try again, or book on WhatsApp.");
      }

      const ok = await loadRazorpay();
      if (!ok || !window.Razorpay) throw new Error("checkout failed to load");

      setState("paying");
      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "Goodson",
        description: "Christmas & New Year gift delivery for your parents",
        prefill: { name: f.senderName, email: f.senderEmail, contact: f.senderPhone },
        notes: { type: "gift" },
        theme: { color: "#3A2E22" },
        handler: async (resp: RazorpayResponse) => {
          setState("submitting");
          const v = await fetch("/api/christmas/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          if (v.ok) {
            trackPurchase({ value: GIFT_PRICE_USD, paymentId: resp.razorpay_payment_id });
            const q = new URLSearchParams({ name: f.senderName.split(" ")[0], for: f.recipientNames });
            router.push(`/christmas/thank-you?${q.toString()}`);
          } else {
            setState("idle");
            setError(
              "We couldn't confirm your payment automatically. If money was deducted, don't worry: message us on WhatsApp and we'll sort it out right away."
            );
          }
        },
        modal: {
          ondismiss: () => {
            setState("idle");
            setError("Payment wasn't completed. You can try again, or book on WhatsApp.");
          },
        },
      });
      rzp.open();
    } catch {
      setState("idle");
      setError("Something went wrong. Please try again, or book on WhatsApp.");
    }
  }

  if (!dates.length) {
    return (
      <div className="rounded-2xl border border-line bg-linen p-8 text-center">
        <p className="font-display text-2xl text-ink">Online bookings for Christmas &amp; New Year have closed.</p>
        <p className="mt-3 text-slate">Message us on WhatsApp and we&apos;ll see if we can still fit you in.</p>
        <a
          href={whatsappLink("Hi Goodson, is it still possible to book a gift delivery for my parents?")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-full bg-marigold px-6 py-3.5 text-sm font-semibold text-ink"
        >
          WhatsApp us
        </a>
      </div>
    );
  }

  const input =
    "w-full rounded-lg border border-line bg-linen px-3 py-2.5 text-charcoal outline-none focus:border-marigold-deep";
  const label = "mb-1 block text-xs uppercase tracking-wide text-slate";
  const card = "rounded-2xl border border-line bg-linen/40 p-6 sm:p-7";
  const busy = state !== "idle";

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* 1. You */}
      <fieldset className={card}>
        <legend className="font-display px-1 text-xl text-ink">1. Your details</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={label} htmlFor="senderName">Your name</label>
            <input id="senderName" required className={input} value={f.senderName} onChange={(e) => set("senderName", e.target.value)} autoComplete="name" />
          </div>
          <div>
            <label className={label} htmlFor="senderEmail">Email</label>
            <input id="senderEmail" type="email" required className={input} value={f.senderEmail} onChange={(e) => set("senderEmail", e.target.value)} autoComplete="email" />
          </div>
          <div>
            <label className={label} htmlFor="senderPhone">WhatsApp number (with country code)</label>
            <input id="senderPhone" type="tel" required placeholder="+1 416 555 0123" className={input} value={f.senderPhone} onChange={(e) => set("senderPhone", e.target.value)} autoComplete="tel" />
          </div>
        </div>
      </fieldset>

      {/* 2. Parents */}
      <fieldset className={card}>
        <legend className="font-display px-1 text-xl text-ink">2. Your parents</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="recipientNames">Their names</label>
            <input id="recipientNames" required placeholder="e.g. Maa & Papa (Sunita & Rajesh Sharma)" className={input} value={f.recipientNames} onChange={(e) => set("recipientNames", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="recipientPhone">Their phone number</label>
            <input id="recipientPhone" type="tel" required placeholder="98XXXXXXXX" className={input} value={f.recipientPhone} onChange={(e) => set("recipientPhone", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="address">Full address</label>
            <textarea id="address" required rows={2} placeholder="House / flat no., street, area, landmark" className={input} value={f.address} onChange={(e) => set("address", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="pincode">PIN code</label>
            <input
              id="pincode"
              required
              inputMode="numeric"
              maxLength={6}
              placeholder="110026"
              className={input}
              value={f.pincode}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                set("pincode", v);
                if (v.length === 6) checkPin(v);
                else setPinStatus("idle");
              }}
            />
            <p className="mt-1.5 min-h-[1.25rem] text-xs">
              {pinStatus === "checking" && <span className="text-slate">Checking…</span>}
              {pinStatus === "ok" && <span className="font-semibold text-go">✓ We deliver here</span>}
              {pinStatus === "no" && (
                <span className="font-semibold text-alert">
                  Sorry, we only deliver in Delhi NCR.{" "}
                  <a className="underline" href={whatsappLink(`Hi Goodson, do you deliver to PIN ${f.pincode}?`)} target="_blank" rel="noopener noreferrer">
                    Ask us
                  </a>
                </span>
              )}
            </p>
          </div>
        </div>
      </fieldset>

      {/* 3. Delivery */}
      <fieldset className={card}>
        <legend className="font-display px-1 text-xl text-ink">3. Delivery &amp; gift</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="date">Date</label>
            <select id="date" required className={input} value={f.date} onChange={(e) => set("date", e.target.value)}>
              <option value="">Choose a date</option>
              {dates.map((d) => (
                <option key={d.date} value={d.date}>{d.label}</option>
              ))}
            </select>
          </div>
          <div>
            <span className={label}>Time</span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(GIFT_SLOTS) as GiftSlot[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => set("slot", s)}
                  className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                    f.slot === s ? "border-ink bg-ink text-paper" : "border-line bg-linen text-charcoal hover:border-marigold-deep"
                  }`}
                >
                  {GIFT_SLOTS[s]}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            <span className={label}>With the bouquet</span>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(GIFT_CHOICES) as GiftChoice[]).map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => set("gift", g)}
                  className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                    f.gift === g ? "border-ink bg-ink text-paper" : "border-line bg-linen text-charcoal hover:border-marigold-deep"
                  }`}
                >
                  {GIFT_CHOICES[g]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </fieldset>

      {/* 4. Card */}
      <fieldset className={card}>
        <legend className="font-display px-1 text-xl text-ink">4. The card</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_auto]">
          <div>
            <label className={label} htmlFor="cardMessage">Your message (we&apos;ll write it by hand)</label>
            <textarea
              id="cardMessage"
              required
              rows={5}
              maxLength={CARD_MESSAGE_MAX}
              placeholder={"Merry Christmas & Happy New Year, Maa & Papa! Missing you both so much. Lots of love, Rohan"}
              className={input}
              value={f.cardMessage}
              onChange={(e) => set("cardMessage", e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-slate">
              {f.cardMessage.length}/{CARD_MESSAGE_MAX}
            </p>
          </div>
          <div>
            <span className={label}>Your photo for the card</span>
            <label className="flex h-40 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-marigold-deep bg-linen text-center text-sm text-slate hover:bg-paper sm:w-36">
              {photoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoPreview} alt="Your photo for the card" className="h-full w-full object-cover" />
              ) : photoBusy ? (
                "Preparing…"
              ) : (
                <>
                  <span className="text-2xl" aria-hidden="true">📷</span>
                  <span className="mt-1 px-2">Add a photo</span>
                </>
              )}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            <p className="mt-1.5 text-xs text-slate sm:w-36">{photo ? "Tap to change" : "Optional, but it makes the card"}</p>
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="notes">Anything we should know? (optional)</label>
            <input id="notes" placeholder="e.g. Call before 7pm · ring the bell twice · Maa loves white lilies" className={input} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>
      </fieldset>

      {/* Pay */}
      <div className="rounded-2xl bg-ink p-6 text-paper sm:p-7">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="font-semibold">{f.date ? `${giftOccasion(f.date)} gift delivery` : "Christmas & New Year gift delivery"}</p>
            <p className="text-sm text-slate-dark">Bouquet · {GIFT_CHOICES[f.gift]} · handwritten card · personal delivery · video</p>
          </div>
          <p className="font-display text-3xl">${GIFT_PRICE_USD}</p>
        </div>

        <label className="mt-5 flex items-start gap-3 text-sm text-slate-dark">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-[#C9A227]" />
          <span>
            I agree to Goodson&apos;s{" "}
            <Link href="/terms" target="_blank" className="underline hover:text-paper">Terms</Link> and{" "}
            <Link href="/refund-policy" target="_blank" className="underline hover:text-paper">Cancellation &amp; Refund Policy</Link>.
          </span>
        </label>

        {error && <p className="mt-4 rounded-lg bg-alert-soft px-4 py-3 text-sm text-alert">{error}</p>}

        <button
          type="submit"
          disabled={busy || photoBusy}
          className="mt-5 w-full rounded-full bg-marigold px-6 py-4 text-base font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marigold/20 disabled:translate-y-0 disabled:opacity-60"
        >
          {state === "submitting" ? "Please wait…" : state === "paying" ? "Complete payment in the Razorpay window…" : `Pay $${GIFT_PRICE_USD} and book`}
        </button>
        <p className="mt-3 text-center text-xs text-slate-dark">Secure card payment by Razorpay. Charged in USD.</p>
      </div>
    </form>
  );
}
