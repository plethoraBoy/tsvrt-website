import AboutUsSection from "./section/AboutUs";
import WhyUsSection from "./section/WhyUs";
import GallerySection from "./section/Gallery";
import ContactSection from "./section/ContactUs";
import BookingSection from "./section/BookaTable";
import Footer from "./section/Footer";
import MenuSection from "./section/Menu";
import ExploreSection from "./section/Explore";
import { SkyviewWorld } from "./components/scene/SkyviewWorld";
import { ScrollToTop } from "./components/ui/ScrollToTop";
import { WhatsAppFloat } from "./components/ui/WhatsAppFloat";
import { EventsSection } from "./section/Events";
import BanquetSection from "./section/Banquet";
import { Ticker } from "./components/ui/Ticker";
import { site } from "@/lib/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://skyviewrestaurant.com";

const restaurantSchema = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "@id": `${siteUrl}/#restaurant`,
  name: site.legalName,
  alternateName: site.name,
  description: site.description,
  url: siteUrl,
  image: `${siteUrl}/assets/restuarant-img/night_view.jpg`,
  logo: `${siteUrl}/assets/images/logo-white.png`,
  telephone: site.phone,
  email: site.email,
  priceRange: "₹₹",
  servesCuisine: ["Continental", "Chinese", "Italian", "Mexican", "Indian"],
  acceptsReservations: "True",
  address: {
    "@type": "PostalAddress",
    streetAddress: site.address.line1,
    addressLocality: "Ambattur, Chennai",
    addressRegion: "Tamil Nadu",
    postalCode: "600053",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 13.1289931,
    longitude: 80.1532915,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "12:00",
      closes: "02:00",
    },
  ],
  hasMenu: `${siteUrl}/#menu`,
  potentialAction: {
    "@type": "ReserveAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${siteUrl}/#book`,
      inLanguage: "en-IN",
      actionPlatform: [
        "http://schema.org/DesktopWebPlatform",
        "http://schema.org/MobileWebPlatform",
      ],
    },
  },
};

export default function Home() {
  return (
    <>
      {/* Persistent full-viewport 3D world behind the page. */}
      <SkyviewWorld />

      {/* First viewport belongs to the 3D world; the page content starts below it.
          pointer-events-none lets drag and hotspot clicks reach the canvas. */}
      <div id="home" className="pointer-events-none h-[100svh]" aria-hidden="true" />

      <main id="main-content" className="relative z-10">
        <Ticker />
        <AboutUsSection />
        <MenuSection />
        <WhyUsSection />
        <ExploreSection />
        <BanquetSection />
        <EventsSection />
        <GallerySection />
        <BookingSection />
        <ContactSection />
      </main>
      <Footer />
      <WhatsAppFloat />
      <ScrollToTop />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantSchema) }}
      />
    </>
  );
}
