import type { MetadataRoute } from "next";

// Web app manifest (served at /manifest.webmanifest and linked from layout
// metadata). Colors match the warm liturgical theme in globals.css:
// forest green --primary #163b2b, cream --cream #f7f2e7, gold --gold #b08a2e.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SDA Church Hub",
    short_name: "SDA Hub",
    description: "Hymnal, Bible, service orders, presenter and church office tools for Seventh-day Adventist Churches",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f2e7",
    theme_color: "#163b2b",
    lang: "en",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
