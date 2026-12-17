import type { Metadata } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import Providers from "./providers";
import Nav from "@/components/Nav";

export const metadata: Metadata = { title: "ROAM — Explore Beyond the Map", description: "Explore every corner of the United States and plan the journey." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:bg-gold focus:p-3 focus:text-night">Skip to content</a>
          <Nav />
          <main id="main">{children}</main>
          <footer className="wrap border-t border-white/10 py-10 text-xs leading-relaxed text-muted">
            ROAM · Explore Beyond the Map. Prices, hours and schedules are planning estimates unless a live provider is named. Boundaries: U.S. Census Bureau. Photography: Wikimedia Commons, credited on each image.
          </footer>
        </Providers>
      </body>
    </html>
  );
}
