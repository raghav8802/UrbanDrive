import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";

const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600"], variable: "--font-display" });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: `${SITE_NAME} | Self-drive cars in Ghaziabad`, template: `%s | ${SITE_NAME}` },
  description: "Rent a self-drive car by the day in Rajendra Nagar, Sahibabad, Ghaziabad. See photos, free dates, mileage and the full price before you book.",
  openGraph: { siteName: SITE_NAME, type: "website", images: ["/cars/jaguar-xjl-side.jpg"] },
};
export const viewport: Viewport = { themeColor: "#14181b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
