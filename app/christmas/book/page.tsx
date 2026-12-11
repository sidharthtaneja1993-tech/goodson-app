import BookingForm from "@/components/christmas/BookingForm";
import { BookIntro, BookOnWhatsApp } from "@/components/christmas/ChristmasPage";
import { NextStep } from "@/components/christmas/ChristmasNav";

// Rebuild hourly so closed booking dates drop off the form on their own.
export const revalidate = 3600;

export const metadata = {
  title: "Book a Christmas or New Year gift for your parents — Goodson",
  description: "Book a personal Christmas or New Year gift delivery for your parents in Delhi NCR. $35, paid securely by card.",
};

export default function Page() {
  return (
    <>
      <section className="bg-paper px-6 py-16 sm:px-10 sm:py-20">
        <BookIntro />
        <div className="mx-auto mt-12 max-w-3xl">
          <BookingForm />
          <BookOnWhatsApp />
        </div>
      </section>
      <NextStep current="/christmas/book" />
    </>
  );
}
