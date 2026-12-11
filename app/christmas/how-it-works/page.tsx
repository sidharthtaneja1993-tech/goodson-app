import { HowItWorks } from "@/components/christmas/ChristmasPage";
import { NextStep } from "@/components/christmas/ChristmasNav";

export const metadata = {
  title: "How the Christmas & New Year gift delivery works — Goodson",
  description:
    "Book online or on WhatsApp, we confirm with you, then a Goodson team member delivers the gift to your parents in Delhi NCR and sends you a video.",
};

export default function Page() {
  return (
    <>
      <HowItWorks />
      <NextStep current="/christmas/how-it-works" />
    </>
  );
}
