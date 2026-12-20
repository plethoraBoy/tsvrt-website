import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import { MotionProvider } from "./components/motion/MotionProvider";
import { ThemeProvider } from "./components/providers/ThemeProvider";
import { ToastProvider } from "./components/providers/ToastProvider";
import { CommandPaletteProvider } from "./components/providers/CommandPalette";
import { HashScroll } from "./components/providers/HashScroll";
import { SmoothScrollProvider } from "./components/providers/SmoothScrollProvider";
import { GsapExperience } from "./components/motion/GsapExperience";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";

// Body and micro-labels: Jost (OFL), a geometric sans with a fashion-editorial
// temperament that stays legible at 10px tracked-out labels and in forms.
const jost = Jost({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

// Display face: Cormorant Garamond (OFL), a high-contrast old-style serif.
// Headlines run light (300) at large sizes; the italic carries the wordmark
// and single-word flourishes. Both fonts are self-hosted by next/font.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://skyviewrestaurant.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The SkyView Rooftop: Multicuisine Restaurant in Chennai",
    template: "%s | The SkyView Rooftop",
  },
  description:
    "Rooftop dining above Ambattur, Chennai. Five cuisines, skyline views, live music, private celebrations and a banquet floor. Reserve your table at The SkyView Rooftop.",
  applicationName: "The SkyView Rooftop",
  keywords: [
    "rooftop restaurant Chennai",
    "multicuisine restaurant Ambattur",
    "SkyView Rooftop",
    "banquet hall Chennai",
    "romantic dinner Chennai",
    "birthday celebration restaurant",
    "rooftop dining Ambattur",
  ],
  authors: [{ name: "The SkyView Rooftop" }],
  creator: "The SkyView Rooftop",
  category: "restaurant",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "The SkyView Rooftop",
    title: "The SkyView Rooftop: Dining above the ordinary",
    description:
      "Five cuisines, one skyline. Rooftop dining, private celebrations and a banquet floor above Ambattur, Chennai.",
    images: [
      {
        url: "/assets/restuarant-img/night_view.jpg",
        width: 1200,
        height: 630,
        alt: "The SkyView Rooftop at night",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The SkyView Rooftop: Dining above the ordinary",
    description:
      "Five cuisines, one skyline. Rooftop dining above Ambattur, Chennai.",
    images: ["/assets/restuarant-img/night_view.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0A08" },
    { media: "(prefers-color-scheme: light)", color: "#F4F0E7" },
  ],
};

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('skyview-theme');
    var theme = stored === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  } catch (error) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jost.variable} ${cormorant.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta
          name="google-site-verification"
          content="PIxKjWdmRYycH8lY3fYCsI68nNJw8kIm0czw4C9gnsQ"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body>
        <ThemeProvider>
          <SmoothScrollProvider>
            <MotionProvider>
              <ToastProvider>
                <CommandPaletteProvider>
                  <HashScroll />
                  <GsapExperience />
                  <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-brass focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-onbrass"
                  >
                    Skip to content
                  </a>
                  <Navbar />
                  {children}
                </CommandPaletteProvider>
              </ToastProvider>
            </MotionProvider>
          </SmoothScrollProvider>
        </ThemeProvider>
        {process.env.VERCEL ? (
          <>
            <SpeedInsights />
            <Analytics />
          </>
        ) : null}
      </body>
    </html>
  );
}
