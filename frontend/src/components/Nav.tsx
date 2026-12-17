"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useApi } from "@/lib/api";

const LINKS = [["/explore", "Explore"], ["/discover", "Discover"], ["/plan", "Plan"], ["/itinerary", "Itinerary"], ["/concierge", "Concierge"]];

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const me = useApi<{ name: string } | null>("/auth/me").data;
  const links = [...LINKS, ["/account", me ? me.name.split(" ")[0] : "Log in"]];
  return (
    <nav aria-label="Main" className="sticky top-0 z-50 border-b border-white/10 bg-night/85 backdrop-blur-xl">
      <div className="wrap flex h-16 items-center justify-between">
        <Link href="/" className="font-display text-2xl tracking-[0.3em]">ROAM</Link>
        <button className="md:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <ul className={`${open ? "flex" : "hidden"} absolute left-0 top-16 w-full flex-col gap-4 border-b border-white/10 bg-night p-5 md:static md:flex md:w-auto md:flex-row md:gap-8 md:border-0 md:bg-transparent md:p-0`}>
          {links.map(([href, label]) => (
            <li key={href}><Link href={href} onClick={() => setOpen(false)} aria-current={path === href ? "page" : undefined}
              className={`text-xs uppercase tracking-[0.18em] hover:text-gold ${path.startsWith(href) ? "text-gold" : "text-muted"}`}>{label}</Link></li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
