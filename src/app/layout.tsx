import type { Metadata } from "next";
import { Radio_Canada, Red_Hat_Mono, Wix_Madefor_Display } from "next/font/google";
import "./globals.css";

const displayFont = Wix_Madefor_Display({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700"],
});

const bodyFont = Radio_Canada({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600"],
});

const monoFont = Red_Hat_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "SodaOps · Antojitos Tribilín",
  description: "Sistema de gestión administrativa y operativa para Soda Antojitos Tribilín",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-screen bg-[#F7FBF1] text-[#161D17] antialiased">{children}</body>
    </html>
  );
}
