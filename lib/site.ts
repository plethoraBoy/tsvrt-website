export const site = {
  name: "The SkyView Rooftop",
  legalName: "The SkyView Rooftop Multicuisine Restaurant",
  tagline: "Dining above the ordinary",
  description:
    "A rooftop multicuisine restaurant above Ambattur, Chennai. Five cuisines, skyline views, live music and private celebrations.",
  phone: "+91 9080 226 632",
  phoneHref: "tel:+919080226632",
  whatsapp: "+91 9080 226 632",
  whatsappHref: "https://wa.me/919080226632",
  email: "info@skyviewrestaurant.com",
  emailHref: "mailto:info@skyviewrestaurant.com",
  address: {
    line1: "No. 22, 3rd Floor, Ambattur Red Hills Road",
    line2: "Ambattur, Chennai",
    line3: "Tamil Nadu 600053",
    full: "No. 22, 3rd Floor, Ambattur Red Hills Road, Ambattur, Chennai, Tamil Nadu 600053",
  },
  hours: "12:00 PM to 02:00 AM",
  hoursLabel: "Open every day",
  // Source for the live "open now" chip in the footer; mirrors the schema hours in app/page.tsx.
  // Closes past midnight, so closeHour < openHour means the window wraps.
  hoursRange: { openHour: 12, closeHour: 2, opensAt: "12:00 PM", closesAt: "02:00 AM" },
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3885.5290633073746!2d80.1532915402157!3d13.128993087254305!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a5263ce30c1aded%3A0xb73ad5e084920af!2sThe%20SkyView%20Rooftop%20Multicuisine%20Restaurant!5e0!3m2!1sen!2sin!4v1748901270309!5m2!1sen!2sin",
  mapLink:
    "https://www.google.com/maps/search/?api=1&query=The+SkyView+Rooftop+Multicuisine+Restaurant+Chennai",
} as const;

export type NavItem = {
  label: string;
  href: string;
  index: string;
};

export const navItems: NavItem[] = [
  { label: "Story", href: "#about-us", index: "01" },
  { label: "Menu", href: "#menu", index: "02" },
  { label: "Experience", href: "#why-us", index: "03" },
  { label: "The Rooftop", href: "#explore", index: "04" },
  { label: "Celebrations", href: "#banquet", index: "05" },
  { label: "Gallery", href: "#gallery", index: "07" },
  { label: "Contact", href: "#contact-us", index: "09" },
];

export const menuCategories = [
  "All",
  "Continental",
  "Chinese",
  "Italian",
  "Mexican",
  "Indian",
] as const;

export type MenuCategory = (typeof menuCategories)[number];

export type MenuItem = {
  name: string;
  category: Exclude<MenuCategory, "All">;
  description: string;
  image: string;
  vegetarian: boolean;
  signature?: boolean;
};

export const menuItems: MenuItem[] = [
  {
    name: "Butter Garlic Prawn Skewer",
    category: "Continental",
    description: "Charred prawns, garlic butter and a squeeze of citrus.",
    image: "/assets/img/menu/BUTTER GARLIC PRAWN SKEWER.webp",
    vegetarian: false,
    signature: true,
  },
  {
    name: "Chicken Stroganoff",
    category: "Continental",
    description: "Tender chicken in a silky mushroom cream, finished with herbs.",
    image: "/assets/img/menu/CHICKEN STROGANOFF.webp",
    vegetarian: false,
  },
  {
    name: "Cottage Cheese Popcorn",
    category: "Continental",
    description: "Crisp cottage cheese bites with a smoky pepper dust.",
    image: "/assets/img/menu/COTTAGE CHEESE POPCORN.webp",
    vegetarian: true,
  },
  {
    name: "Grilled Chicken Burritos",
    category: "Mexican",
    description: "Warm tortillas, grilled chicken, rice and a bright salsa.",
    image: "/assets/img/menu/GRILLED CHICKEN BURRITOS.webp",
    vegetarian: false,
  },
  {
    name: "Grilled Fish Steak",
    category: "Continental",
    description: "Charred fish, lemon-herb butter and a crisp garden salad.",
    image: "/assets/img/menu/GRILLED FISH STEAK.webp",
    vegetarian: false,
    signature: true,
  },
  {
    name: "Malai Chicken Tikka",
    category: "Indian",
    description: "Creamy marinade, gentle spice, finished over the flame.",
    image: "/assets/img/menu/MALAI CHICKEN TIKKA.webp",
    vegetarian: false,
  },
  {
    name: "Mexican Chicken Skewer",
    category: "Mexican",
    description: "Smoky chicken, peppers and a warm chilli glaze.",
    image: "/assets/img/menu/MEXICAN CHICKEN SKEWER.webp",
    vegetarian: false,
  },
  {
    name: "Mixed Non-Veg Noodles",
    category: "Chinese",
    description: "Wok-tossed noodles with chicken, prawn and crisp vegetables.",
    image: "/assets/img/menu/MIXED NONVEG NOODLES.webp",
    vegetarian: false,
  },
  {
    name: "Mutton Rogan Josh",
    category: "Indian",
    description: "Slow-cooked mutton in a fragrant Kashmiri-style gravy.",
    image: "/assets/img/menu/MUTTON ROGAN JOSH.webp",
    vegetarian: false,
    signature: true,
  },
  {
    name: "Paneer Tikka",
    category: "Indian",
    description: "Charred paneer, peppers and a mint-yoghurt drizzle.",
    image: "/assets/img/menu/PANEER TIKKA.webp",
    vegetarian: true,
  },
  {
    name: "Peri Peri Chicken Wings",
    category: "Continental",
    description: "Sticky, fiery wings with a cooling house dip.",
    image: "/assets/img/menu/PERI PERI CHICKEN WINGS.webp",
    vegetarian: false,
  },
  {
    name: "Reshmi Kebab",
    category: "Indian",
    description: "Silken chicken kebabs with cashew and cream.",
    image: "/assets/img/menu/RESHMI KEBAB.webp",
    vegetarian: false,
  },
  {
    name: "Roasted Chicken Steak",
    category: "Continental",
    description: "Roasted chicken, caramelised onion and a mushroom pan sauce.",
    image:
      "/assets/img/menu/ROASTED CHICKEN STEAK WITH MUSHROOM ONION SAUCE.webp",
    vegetarian: false,
  },
  {
    name: "Spicy Mexican Pasta",
    category: "Italian",
    description: "Pasta tossed in a smoky tomato-chilli sauce with peppers.",
    image: "/assets/img/menu/SPICY MEXICAN PASTA _1.webp",
    vegetarian: true,
  },
];

export type Occasion = {
  title: string;
  category: string;
  description: string;
  image: string;
  alt: string;
};

// Occasion imagery uses photographs of the actual SkyView premises. The
// previous stock interiors (other venues, a manor house dining room) were
// retired so nothing on the site implies a room that is not SkyView's.
export const occasions: Occasion[] = [
  {
    title: "Birthday celebrations",
    category: "Birthdays",
    description:
      "A candlelit table, a favourite cake and the city sparkling behind you.",
    image: "/assets/img/gallerysection/rootop5.jpg",
    alt: "Rooftop tables set for service at SkyView",
  },
  {
    title: "Private dinners",
    category: "Private dining",
    description:
      "An intimate table, a menu of your own and service that disappears into the background.",
    image: "/assets/img/about/about.jpg",
    alt: "The SkyView dining room set for the evening",
  },
  {
    title: "Bespoke events",
    category: "Custom",
    description:
      "Tell us the occasion. We will shape the room, the menu and the evening around it.",
    image: "/assets/img/banquet/Banhall.jpg",
    alt: "The SkyView banquet hall",
  },
  {
    title: "Family gatherings",
    category: "Family",
    description:
      "Long tables, shared plates and enough room for everyone you love.",
    image: "/assets/img/gallerysection/frame-aisle.jpg",
    alt: "Rooftop tables at SkyView from floor level",
  },
  {
    title: "Romantic evenings",
    category: "For two",
    description:
      "Two seats, one skyline and a dinner that takes its time.",
    image: "/assets/restuarant-img/night_view.jpg",
    alt: "The SkyView rooftop at night",
  },
];

export type GalleryItem = {
  src: string;
  alt: string;
  caption: string;
};

// Captions describe what each photograph actually shows; the frame-*.jpg
// stills are 1920px frames from the restaurant's own rooftop film.
export const galleryItems: GalleryItem[] = [
  {
    src: "/assets/restuarant-img/hero-poster.jpg",
    alt: "Rooftop tables under pendant lights at night",
    caption: "The rooftop at night",
  },
  {
    src: "/assets/img/gallerysection/frame-aisle.jpg",
    alt: "A low view along the SkyView rooftop tables",
    caption: "Between the tables",
  },
  {
    src: "/assets/img/gallerysection/rootop3.jpg",
    alt: "Musicians performing live at SkyView",
    caption: "Live music nights",
  },
  {
    src: "/assets/img/gallerysection/rootop5.jpg",
    alt: "Staff setting rooftop tables during the day",
    caption: "Setting up for service",
  },
  {
    src: "/assets/img/gallerysection/rootop2.jpg",
    alt: "Guests dining on the rooftop in the evening",
    caption: "An evening on the rooftop",
  },
  {
    src: "/assets/img/gallerysection/frame-tabletop.jpg",
    alt: "A set table with water glasses at SkyView",
    caption: "Set before service",
  },
  {
    src: "/assets/img/gallerysection/rootop.jpg",
    alt: "The service counter at SkyView",
    caption: "The counter",
  },
  {
    src: "/assets/restuarant-img/night_view.jpg",
    alt: "SkyView tables after dark",
    caption: "After dark",
  },
  {
    src: "/assets/img/banquet/Banhall.jpg",
    alt: "The SkyView banquet hall",
    caption: "The banquet floor",
  },
  {
    src: "/assets/img/banquet/bqbg.jpg",
    alt: "The illuminated SkyView Banquet sign",
    caption: "SkyView Banquet",
  },
];

export const stats = [
  { value: 5, suffix: "", label: "Cuisines on the menu" },
  { value: 7, suffix: "", label: "Days open every week" },
  { value: 12, suffix: "+", label: "Guests at one table" },
] as const;

