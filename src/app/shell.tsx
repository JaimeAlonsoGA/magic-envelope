import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import {
  Bebas_Neue, Cinzel, Courier_Prime, Fredoka, IM_Fell_English, Inter, Kalam, MedievalSharp, Monoton, Playfair_Display, Press_Start_2P, Righteous, Space_Grotesk, VT323,
  JetBrains_Mono, Unbounded, Syne, Orbitron, Bungee, Jost, Caveat, La_Belle_Aurore, Patrick_Hand, Pinyon_Script, Cormorant_Garamond, UnifrakturCook, Pacifico, Lobster, Rye, Limelight, Creepster, Mountains_of_Christmas, Bangers, Shrikhand, Bodoni_Moda, DM_Serif_Display,
  Mrs_Saint_Delafield, Mr_Dafoe, Homemade_Apple,
  Google_Sans,
} from "next/font/google";
import { NativeShell } from "@/components/native-shell";
import { Telemetry } from "@/components/telemetry";
import { DESCRIPTION, SITE_NAME, TITLE, ogImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import type { Lang } from "@/lib/model";
import "./globals.css";

/*
 * The document shell shared by the two root layouts: (site) for English and the app itself, [lang] for
 * the localized pages. Two roots so <html lang> is right in the HTML a crawler or screen reader gets,
 * without reading headers (which would make every page dynamic).
 */

// The app's own hand is the only preloaded face; it draws every page's headline.
const kalam = Kalam({ variable: "--font-kalam", weight: ["400", "700"], subsets: ["latin"] });
// Letter-style fonts: not preloaded, fetched only when a letter uses them.
const medieval = MedievalSharp({ variable: "--font-medieval", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const fell = IM_Fell_English({ variable: "--font-fell", weight: "400", style: ["normal", "italic"], subsets: ["latin"], preload: false, display: "swap" });
// (next/font needs literal options: no shared object spread.)
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"], preload: false, display: "swap" });
// only for "Continue with Google", as its brand rules ask
const google = Google_Sans({ variable: "--font-google", weight: "500", subsets: ["latin"], preload: false, display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], style: ["normal", "italic"], preload: false, display: "swap" });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], preload: false, display: "swap" });
const monoton = Monoton({ variable: "--font-monoton", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const righteous = Righteous({ variable: "--font-righteous", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const pixel = Press_Start_2P({ variable: "--font-pixel", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const vt323 = VT323({ variable: "--font-vt323", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], preload: false, display: "swap" });
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], preload: false, display: "swap" });
const courier = Courier_Prime({ variable: "--font-courier", weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], preload: false, display: "swap" });
const bebas = Bebas_Neue({ variable: "--font-bebas", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], preload: false, display: "swap" });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], preload: false, display: "swap" });
const syne = Syne({ variable: "--font-syne", subsets: ["latin"], preload: false, display: "swap" });
const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"], preload: false, display: "swap" });
const bungee = Bungee({ variable: "--font-bungee", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const jost = Jost({ variable: "--font-jost", subsets: ["latin"], preload: false, display: "swap" });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], preload: false, display: "swap" });
const aurore = La_Belle_Aurore({ variable: "--font-aurore", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const patrick = Patrick_Hand({ variable: "--font-patrick", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const pinyon = Pinyon_Script({ variable: "--font-pinyon", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", weight: ["400", "600"], subsets: ["latin"], preload: false, display: "swap" });
const fraktur = UnifrakturCook({ variable: "--font-fraktur", weight: "700", subsets: ["latin"], preload: false, display: "swap" });
const pacifico = Pacifico({ variable: "--font-pacifico", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const lobster = Lobster({ variable: "--font-lobster", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const rye = Rye({ variable: "--font-rye", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const limelight = Limelight({ variable: "--font-limelight", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const creepster = Creepster({ variable: "--font-creepster", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const xmas = Mountains_of_Christmas({ variable: "--font-xmas", weight: ["400", "700"], subsets: ["latin"], preload: false, display: "swap" });
const bangers = Bangers({ variable: "--font-bangers", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const shrikhand = Shrikhand({ variable: "--font-shrikhand", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], preload: false, display: "swap" });
const dmserif = DM_Serif_Display({ variable: "--font-dmserif", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const delafield = Mrs_Saint_Delafield({ variable: "--font-delafield", weight: "400", subsets: ["latin", "latin-ext"], preload: false, display: "swap" });
const dafoe = Mr_Dafoe({ variable: "--font-dafoe", weight: "400", subsets: ["latin", "latin-ext"], preload: false, display: "swap" });
const homemade = Homemade_Apple({ variable: "--font-homemade", weight: "400", subsets: ["latin"], preload: false, display: "swap" });
const fontVars = [kalam, medieval, fell, playfair, inter, grotesk, monoton, righteous, pixel, vt323, cinzel, fredoka, courier, bebas,
  mono, unbounded, syne, orbitron, bungee, jost, caveat, aurore, patrick, pinyon, cormorant, fraktur, pacifico, lobster, rye, limelight, creepster, xmas, bangers, shrikhand, bodoni, dmserif, delafield, dafoe, homemade, google].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${TITLE} · ${SITE_NAME}`, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["online invitations", "event invitations", "launch invitations", "party invitations", "letter online", "free invitations", "RSVP", "invitaciones online", "invitaciones para eventos", "carta online"],
  authors: [{ name: "Jaime Alonso", url: "https://jaimealonso.dev" }],
  creator: "Jaime Alonso",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, title: `${TITLE} · ${SITE_NAME}`, description: DESCRIPTION, url: "/", images: [ogImage("en")] },
  twitter: { card: "summary_large_image", title: `${TITLE} · ${SITE_NAME}`, description: DESCRIPTION, images: [ogImage("en").url] },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  verification: { google: "0Ry0LUlnmH6gsbo3HStK0rYVFb7n7faZntGZ7T4C53w" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f1" },
    { media: "(prefers-color-scheme: dark)", color: "#17161b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function Document({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} className={`${fontVars} h-full antialiased`}>
      <body className="min-h-full">
        <NativeShell />
        {children}
        <Telemetry />
      </body>
    </html>
  );
}
