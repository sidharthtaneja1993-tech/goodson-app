import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChristmasNav from "@/components/christmas/ChristmasNav";

// Shared frame for all the Christmas gift pages: site header, the tab bar, footer.
export default function ChristmasLayout({ children }: { children: React.ReactNode }) {
  return (
    <main>
      <div className="relative bg-linen px-6 pt-36 sm:px-10 sm:pt-40">
        <Header />
      </div>
      <ChristmasNav />
      {children}
      <Footer />
    </main>
  );
}
