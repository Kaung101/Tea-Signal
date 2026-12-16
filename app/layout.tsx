import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tea Signal — AI Competitor Intelligence",
  description: "Turn Thailand beverage market signals into evidence-backed, testable business moves.",
  openGraph: {
    title: "Tea Signal — AI Competitor Intelligence",
    description: "Know the market. Move before it does.",
    images: [{ url: "/tea.webp", alt: "Tea Signal competitor intelligence" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tea Signal — AI Competitor Intelligence",
    description: "Know the market. Move before it does.",
    images: ["/tea.webp"],
  },
  icons: {
    icon: "/tea.webp",
    shortcut: "/tea.webp",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
