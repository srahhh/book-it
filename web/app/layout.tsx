import type { Metadata, Viewport } from "next";
import { League_Spartan, Literata } from "next/font/google";
import { DeviceProvider } from "@/components/DeviceProvider";
import "./globals.css";

const league = League_Spartan({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-league", display: "swap" });
const literata = Literata({ subsets: ["latin"], weight: ["300", "400"], variable: "--font-literata", display: "swap" });

export const metadata: Metadata = {
  title: "Book It",
  description: "Pick the next book together, see who's bringing what, and keep notes on what you read.",
  robots: { index: false, follow: false },
  // Added to the home screen, it opens full screen with no browser bars.
  appleWebApp: { capable: true, title: "Book It", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F3F0",
  // Draw to the phone's edges, so the tab bar's colour runs down under the home bar.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${league.variable} ${literata.variable}`}>
      <body>
        <DeviceProvider>{children}</DeviceProvider>
      </body>
    </html>
  );
}
