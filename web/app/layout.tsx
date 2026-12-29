import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { League_Spartan, Literata } from "next/font/google";
import { Topper } from "@/components/Brand";
import { DeviceProvider } from "@/components/DeviceProvider";
import { SPLASH_SCRIPT, Splash } from "@/components/Splash";
import "./globals.css";

const league = League_Spartan({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-league", display: "swap" });
const literata = Literata({ subsets: ["latin"], weight: ["300", "400"], variable: "--font-literata", display: "swap" });

export const metadata: Metadata = {
  title: "Book It",
  description: "Pick the next book together, see who's bringing what, and keep notes on what you read.",
  robots: { index: false, follow: false },
  // Added to the home screen, it opens full screen with no browser bars.
  appleWebApp: { capable: true, title: "Book It", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png", icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // The grey of the open book at the top of the screen, so the status bar runs into it.
  themeColor: "#DDD9D8",
  // Draw to the phone's edges, so the tab bar's colour runs down under the home bar.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${league.variable} ${literata.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      </head>
      <body>
        <div className="status-strip" aria-hidden="true" />
        <Topper />
        <DeviceProvider>{children}</DeviceProvider>
        <Splash />
        {/* Microsoft Clarity: session recordings and heatmaps for the Dec 2026 user test. Production only, so local
            testing isn't recorded. Masking is Relaxed in the Clarity project (page text shows; typed input is always hidden).
            The id must not be "clarity": browsers expose an element's id as a window global, and the snippet would
            find the <script> there instead of making its queue, so nothing would record. */}
        {process.env.NODE_ENV === "production" ? (
          <Script id="ms-clarity-tag" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","ztm5ncxyra");`}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
