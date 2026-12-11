// Sections used by the Christmas & New Year gift pages (app/christmas/*).
import Image from "next/image";
import Link from "next/link";
import FadeIn from "@/components/FadeIn";
import { GIFT_PRICE_USD } from "@/lib/christmas";
import { whatsappLink } from "@/lib/whatsapp";

export const WA_MESSAGE = "Hi Goodson, I'd like to book the Christmas / New Year gift delivery for my parents.";

const btnPrimary =
  "rounded-full bg-marigold px-6 py-3.5 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marigold/20";

function PageIntro({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-slate">{eyebrow}</p>
      <h1 className="font-display mt-4 text-4xl tracking-tight text-ink sm:text-5xl">{title}</h1>
      {sub && <p className="mx-auto mt-4 max-w-xl text-lg text-slate">{sub}</p>}
    </div>
  );
}

/* ---------- Page 1: Overview ---------- */

const HIGHLIGHTS = [
  ["💐", "Bouquet, cake & your card", "Fresh flowers, a plum cake and a handwritten card with your photo."],
  ["🤝", "Delivered in person", "A Goodson team member, not a courier, hands it over with a smile."],
  ["📹", "You see the moment", "We send you a video of their faces the same day."],
] as const;

export function Overview() {
  return (
    <>
      <section className="bg-linen px-6 pb-20 pt-12 sm:px-10 sm:pt-16">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <FadeIn>
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-marigold" />
              <span className="font-mono text-xs uppercase tracking-widest text-slate">Christmas &amp; New Year · Delhi NCR</span>
            </div>
            <h1 className="font-display max-w-xl text-5xl leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Can&apos;t be home this Christmas or New Year? <em className="text-alert">We&apos;ll be at their door.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate">
              A Goodson team member personally delivers a festive bouquet, a plum cake and a handwritten card with
              your photo to your parents on Christmas or New Year, and sends you a video of the moment.
            </p>
            <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
              <p className="font-display text-5xl text-ink">
                ${GIFT_PRICE_USD}
                <span className="ml-2 align-middle font-sans text-sm text-slate">all inclusive</span>
              </p>
              <span className="rounded-full border border-alert/30 bg-alert-soft px-3 py-1.5 text-xs font-semibold text-alert">
                Book by 22 Dec for Christmas · 29 Dec for New Year
              </span>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/christmas/book" className={btnPrimary}>Book the gift</Link>
              <Link href="/christmas/gift" className="rounded-full border border-line px-6 py-3.5 text-sm font-semibold text-ink transition-colors duration-200 hover:border-ink">
                See what&apos;s inside
              </Link>
            </div>
          </FadeIn>
          <FadeIn delay={150}>
            <div className="overflow-hidden rounded-2xl border border-line shadow-2xl">
              <Image
                src="/christmas/delivery.jpg"
                alt="A Goodson team member handing a festive bouquet, plum cake and card with a photo to an elderly couple at their door"
                width={1122}
                height={1000}
                priority
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="bg-paper px-6 py-16 sm:px-10">
        <ul className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map(([icon, title, body]) => (
            <li key={title} className="rounded-2xl border border-line bg-linen/50 p-6">
              <span className="text-3xl" aria-hidden="true">{icon}</span>
              <p className="mt-3 font-semibold text-ink">{title}</p>
              <p className="mt-1 text-sm text-slate">{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/* ---------- Page 2: What's inside ---------- */

const INCLUDED = [
  ["💐", "Fresh festive bouquet", "Red roses, white lilies and pine, wrapped and tied with a ribbon."],
  ["🎂", "Plum cake on a tray", "Egg or eggless. Or choose a festive gift pack instead."],
  ["✍️", "Handwritten card with your photo", "Your words for Christmas or New Year, written by hand, with your photo printed and clipped on."],
  ["🤝", "Delivered by a Goodson team member", "Not a courier. A trained, friendly person who hands it over and stays a few minutes."],
  ["📹", "A video of the moment", "Sent to you on WhatsApp after the visit, so you can see their faces."],
] as const;

export function WhatsInside() {
  return (
    <section className="bg-paper px-6 py-16 sm:px-10 sm:py-20">
      <PageIntro eyebrow="What's inside" title="Everything they'll receive" sub={`One complete gift, delivered in person. $${GIFT_PRICE_USD}, no delivery charges.`} />
      <div className="mx-auto mt-14 grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
        <FadeIn>
          <div className="overflow-hidden rounded-2xl border border-line shadow-xl">
            <Image
              src="/christmas/whats-inside.jpg"
              alt="A festive bouquet, a plum cake on a wooden tray and a handwritten card with a photo"
              width={1122}
              height={760}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="h-auto w-full"
            />
          </div>
        </FadeIn>
        <FadeIn delay={100}>
          <ul className="space-y-6">
            {INCLUDED.map(([icon, title, body]) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linen text-xl" aria-hidden="true">{icon}</span>
                <div>
                  <p className="font-semibold text-ink">{title}</p>
                  <p className="mt-0.5 text-sm text-slate">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-10 rounded-2xl bg-ink p-6 text-paper">
            <p className="font-display text-3xl">${GIFT_PRICE_USD} <span className="font-sans text-sm text-slate-dark">all inclusive</span></p>
            <p className="mt-1 text-sm text-slate-dark">Flowers vary slightly with what&apos;s freshest that day.</p>
            <Link href="/christmas/book" className={`${btnPrimary} mt-5 inline-block`}>Book the gift</Link>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

/* ---------- Page 3: How it works + FAQ ---------- */

const STEPS = [
  ["Book online or on WhatsApp", "Fill in your parents' details, your message and your photo, then pay $35 securely by card."],
  ["We confirm with you", "We message you on WhatsApp to check everything, and call your parents shortly before we arrive."],
  ["We deliver and send you the video", "On Christmas or New Year, a Goodson team member hands over the gift in person, and you get the video the same day."],
] as const;

const FAQS = [
  ["Which areas do you deliver to?", "Delhi, Gurugram, Noida, Ghaziabad and Faridabad. The booking form checks your parents' PIN code before you pay."],
  ["When is the last day to book?", "22 December for delivery on 24 or 25 December, and 29 December for 31 December or 1 January. Slots are limited each day."],
  ["Will it look exactly like the photos?", "Very close. Flowers vary a little with what's freshest that day."],
  ["What if my parents aren't home?", "We call them before we set out. If they're out, we agree a new time with you on WhatsApp."],
  ["I need to change the date or address.", "Message us on WhatsApp at least 24 hours before the delivery and we'll update it."],
  ["How do I pay?", "By card (Visa, Mastercard, Amex) through Razorpay, charged in USD. If you book on WhatsApp, we send you a secure payment link."],
] as const;

export function HowItWorks() {
  return (
    <>
      <section className="bg-paper px-6 py-16 sm:px-10 sm:py-20">
        <PageIntro eyebrow="How it works" title="Three simple steps" sub="You book from anywhere in the world. We take care of everything in Delhi NCR." />
        <ol className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-line bg-linen/50 p-7">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-marigold font-display text-lg text-ink">{i + 1}</span>
              <p className="mt-5 font-semibold text-ink">{title}</p>
              <p className="mt-1 text-sm text-slate">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-linen px-6 py-16 sm:px-10 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl tracking-tight text-ink">Questions</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-paper">
            {FAQS.map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {q}
                  <span className="text-marigold-deep transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-slate">
            Another question?{" "}
            <a href={whatsappLink("Hi Goodson, I have a question about the Christmas / New Year gift delivery.")} target="_blank" rel="noopener noreferrer" className="font-semibold text-go underline underline-offset-4">
              Ask us on WhatsApp
            </a>
          </p>
        </div>
      </section>
    </>
  );
}

/* ---------- Page 4: Book (intro; the form is BookingForm) ---------- */

export function BookIntro() {
  return (
    <PageIntro
      eyebrow={`Book now · $${GIFT_PRICE_USD}`}
      title="Book the gift"
      sub={`Takes about 2 minutes. You'll pay $${GIFT_PRICE_USD} by card at the end.`}
    />
  );
}

export function BookOnWhatsApp() {
  return (
    <p className="mt-6 text-center text-sm text-slate">
      Prefer to chat?{" "}
      <a href={whatsappLink(WA_MESSAGE)} target="_blank" rel="noopener noreferrer" className="font-semibold text-go underline underline-offset-4">
        Book on WhatsApp instead
      </a>
    </p>
  );
}

/* ---------- Shared: parent care cross-sell ---------- */

export function CareCrossSell() {
  return (
    <section className="bg-paper px-6 pb-16 sm:px-10">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-3xl bg-ink p-8 text-paper sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-slate-dark">Goodson parent care</p>
          <p className="font-display mt-2 text-2xl sm:text-3xl">Looking for ongoing care for your parents?</p>
          <p className="mt-2 max-w-xl text-sm text-slate-dark">
            Regular visits, 24×7 emergency help, doctor and hospital escorts, banking errands and WhatsApp updates,
            all year round. From $59 a month.
          </p>
        </div>
        <Link href="/#plans" className="shrink-0 rounded-full bg-marigold px-6 py-3.5 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5">
          See care plans →
        </Link>
      </div>
    </section>
  );
}

