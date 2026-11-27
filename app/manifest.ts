import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The SkyView Rooftop",
    short_name: "SkyView",
    description:
      "Rooftop multicuisine restaurant above Ambattur, Chennai. Reserve a table at The SkyView Rooftop.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0b09",
    theme_color: "#0c0b09",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
