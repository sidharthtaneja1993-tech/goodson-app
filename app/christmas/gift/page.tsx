import { WhatsInside } from "@/components/christmas/ChristmasPage";
import { NextStep } from "@/components/christmas/ChristmasNav";

export const metadata = {
  title: "What's inside the Christmas & New Year gift — Goodson",
  description:
    "A festive bouquet, a plum cake (or gift pack) and a handwritten card with your photo, delivered in person to your parents in Delhi NCR, with a video sent to you. $35.",
};

export default function Page() {
  return (
    <>
      <WhatsInside />
      <NextStep current="/christmas/gift" />
    </>
  );
}
