import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, Cinzel, Caveat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FestivalHubButton from "@/components/FestivalHubButton";
import { getSettings } from "@/lib/settings";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

/* Poster wordmark face — burnished gold serif */
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-cinzel",
  display: "swap",
});

/* Poster script line — "Arts Unite Reality & AI" */
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Jawahir — Towards Certainity | Widad Friends",
    template: "%s · Jawahir",
  },
  description:
    "Jawahir — Towards Certainity. The festival presented by WIDAD FRIENDS: programs, automated schedule, houses, committee and live scores.",
  keywords: [
    "AURA",
    "WIDAD FRIENDS",
    "class festival",
    "ALPHA",
    "BETA",
    "leaderboard",
    "events",
  ],
  openGraph: {
    title: "Jawahir — Towards Certainity",
    description:
      "Presented by WIDAD FRIENDS — Jawahir, Towards Certainity. Programs, houses, schedule and live scores.",
    type: "website",
    siteName: "Jawahir",
  },
  twitter: {
    card: "summary_large_image",
    title: "AURA — Where Talent Meets Excellence",
    description:
      "Official class festival by WIDAD FRIENDS UNION. Explore events, teams, schedule & scores.",
  },
  metadataBase: new URL("https://aura-festival.example"),
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();
  return (
    <html lang="en" className={`${jakarta.variable} ${cinzel.variable} ${caveat.variable}`}>
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-royal focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <Navbar />
        <div id="main-content">{children}</div>
        <FestivalHubButton />
        <Footer initial={settings} />
      </body>
    </html>
  );
}
