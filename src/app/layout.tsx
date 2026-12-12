import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";
import OfflineIndicator from "./components/OfflineIndicator";

export const metadata: Metadata = {
  title: "SDA Church Hub",
  description: "Hymnal, Bible, service orders and church office for Seventh-day Adventist Churches",
  applicationName: "SDA Church Hub",
  // Served from src/app/manifest.ts at /manifest.webmanifest (Next links it
  // automatically when `manifest` is set here as well).
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SDA Hub",
  },
};

export const viewport: Viewport = {
  themeColor: "#163b2b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <ServiceWorkerRegister />
        <OfflineIndicator />
      </body>
    </html>
  );
}
