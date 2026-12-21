import { Geist, Geist_Mono } from "next/font/google";

/**
 * Swap your Google Fonts here in one place.
 * Next.js requires static literal arguments for `next/font/google`.
 */
export const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
});

export const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono-loaded",
});

export const fontClassNames = `${fontSans.variable} ${fontMono.variable}`;
