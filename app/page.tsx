import AboutUsSection from "./section/AboutUs";
import WhyUsSection from "./section/WhyUs";
import GallerySection from "./section/Gallery";
import ContactSection from "./section/ContactUs";
import BookingSection from "./section/BookaTable";
import Footer from "./section/Footer";
import MenuSection from "./section/Menu";
import HeroSection from "./section/Hero";
import { ScrollToTop } from "./components/ui/ScrollToTop";
import { EventsSection } from "./section/Events";
import BanquetSection from "./section/Banquet";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <AboutUsSection />
      <BanquetSection />
      <WhyUsSection />
      <EventsSection />
      <MenuSection />
      <GallerySection />
      <BookingSection />
      <ContactSection />
      <Footer />
      <ScrollToTop />
    </main>
  );
}
