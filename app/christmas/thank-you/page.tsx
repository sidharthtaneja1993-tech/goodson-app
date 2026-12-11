import Link from "next/link";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata = {
  title: "Your gift is booked — Goodson",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; for?: string }>;
}) {
  const { name, for: recipients } = await searchParams;
  const first = name?.slice(0, 40);
  const who = recipients?.slice(0, 80) || "your parents";

  return (
    <section className="bg-linen px-6 pb-24 pt-12 sm:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-5xl" aria-hidden="true">🎄🎆</p>
          <h1 className="font-display mt-6 text-4xl tracking-tight text-ink sm:text-5xl">
            Thank you{first ? `, ${first}` : ""}. It&apos;s booked.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate">
            Your payment went through and a Goodson team member will personally deliver the gift to {who}.
            We&apos;ve emailed you a confirmation.
          </p>

          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-line bg-paper p-6 text-left">
            <p className="font-semibold text-ink">What happens next</p>
            <ol className="mt-3 space-y-2 text-sm text-slate">
              <li><span className="font-semibold text-ink">1.</span> We message you on WhatsApp to confirm the details.</li>
              <li><span className="font-semibold text-ink">2.</span> On the day, we call your parents before we set out.</li>
              <li><span className="font-semibold text-ink">3.</span> After the visit, we send you a video of the moment.</li>
            </ol>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a
              href={whatsappLink("Hi Goodson, I just booked the gift delivery for my parents.")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-marigold px-6 py-3.5 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5"
            >
              Message us on WhatsApp
            </a>
            <Link
              href="/#plans"
              className="rounded-full border border-line px-6 py-3.5 text-sm font-semibold text-ink transition-colors duration-200 hover:border-ink"
            >
              See Goodson parent care
            </Link>
          </div>
        </div>
    </section>
  );
}
