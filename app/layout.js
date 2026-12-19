// This file wraps EVERY page of the website.
// It loads our 3 fonts and puts them on the <html> tag, so any page can use them.
import { Geist, Geist_Mono, Pixelify_Sans } from "next/font/google";
import "./globals.css";

// normal text font
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// code-looking font
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// the blocky "pixel game" font, used for headings (class: font-pixel)
const pixelifySans = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata = {
  title: "Co-founder Lite",
  description: "Your AI co-founder team",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${pixelifySans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
