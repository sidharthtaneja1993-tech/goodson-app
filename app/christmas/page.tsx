import { Overview, CareCrossSell } from "@/components/christmas/ChristmasPage";
import { NextStep } from "@/components/christmas/ChristmasNav";

export const metadata = {
  title: "Christmas & New Year gift delivery for your parents in Delhi NCR — Goodson",
  description:
    "Can't be home this Christmas or New Year? A Goodson team member personally delivers a festive bouquet, plum cake and a handwritten card with your photo to your parents in Delhi NCR, and sends you a video of the moment. $35.",
  openGraph: {
    title: "Can't be home this Christmas or New Year? We'll be at their door.",
    description:
      "Bouquet + plum cake + handwritten card with your photo, delivered personally to your parents in Delhi NCR. $35.",
    url: "https://goodson.in/christmas",
    siteName: "Goodson",
    images: [{ url: "/christmas/share.jpg", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Can't be home this Christmas or New Year? We'll be at their door.",
    description: "Bouquet + plum cake + handwritten card with your photo, delivered personally in Delhi NCR. $35.",
    images: ["/christmas/share.jpg"],
  },
};

export default function Page() {
  return (
    <>
      <Overview />
      <NextStep current="/christmas" />
      <CareCrossSell />
    </>
  );
}
