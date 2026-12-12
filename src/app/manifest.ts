import type { MetadataRoute } from "next";

// Web app manifest (served at /manifest.webmanifest and linked from layout
// metadata). Colors match the warm liturgical theme in globals.css:
// deep slate --primary #1e293b, slate-100 --cream #f1f5f9, amber --gold #d97706.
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
    background_color: "#f8fafc",
    theme_color: "#1e293b",
    lang: "en",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
