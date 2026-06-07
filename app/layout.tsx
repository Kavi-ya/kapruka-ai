import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kavi — Kapruka AI Shopping Assistant",
  description: "Shop Sri Lanka's #1 gifting platform with AI. Send gifts, flowers, cakes and more.",
  openGraph: {
    title: "Kavi — Kapruka AI Shopping",
    description: "Your AI gift guide for Sri Lanka 🇱🇰",
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
