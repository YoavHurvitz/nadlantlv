import {
  Amatic_SC,
  Assistant,
  Cormorant_Garamond,
  Frank_Ruhl_Libre,
  PT_Serif,
  Source_Sans_3,
} from "next/font/google";

/** Same families, weights, and italics as brand/tokens.css. Self-hosted. */
const assistant = Assistant({
  subsets: ["hebrew", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-assistant",
});

const frank = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: ["500", "700", "800"],
  display: "swap",
  variable: "--font-frank",
});

const amatic = Amatic_SC({
  subsets: ["hebrew", "latin", "cyrillic"],
  weight: "700",
  display: "swap",
  variable: "--font-amatic",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: "italic",
  weight: ["500", "600"],
  display: "swap",
  variable: "--font-cormorant",
});

/** Cyrillic for :lang(ru). Not preloaded on the Hebrew pages. */
const ptSerif = PT_Serif({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-pt-serif",
  preload: false,
});

const sourceSans = Source_Sans_3({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-source-sans",
  preload: false,
});

export const fontVariables = [
  assistant.variable,
  frank.variable,
  amatic.variable,
  cormorant.variable,
  ptSerif.variable,
  sourceSans.variable,
].join(" ");
