"use client";
import { useState } from "react";
import Photo from "@/components/Photo";
import { useApi } from "@/lib/api";
import { usd } from "@/lib/format";
import type { Attraction, City } from "@/lib/types";
import { type Kind, type Venue, VENUES } from "@/lib/venues";

const STAY_RATES: [string, number][] = [["Hostel bed", 45], ["Budget", 95], ["Mid-range", 170], ["Unique stay", 230], ["Resort", 320], ["Luxury", 430]];

function Card({ venue, city, backup }: { venue: Venue; city: City; backup?: string }) {
  const [name, area, note, price, wiki, pictured] = venue;
  return (
    <li className="panel group flex flex-col overflow-hidden rounded-md">
      <Photo wiki={[wiki, pictured, backup ?? "", city.wiki]} subject={wiki} alt={`${name}, ${area}`} className="aspect-[4/3]" />
      <div className="flex flex-1 flex-col p-4">
        <h4 className="font-display text-xl leading-snug">{name}</h4>
        <p className="mt-1 flex justify-between gap-3 text-xs text-muted"><span>{area}</span><span className="text-gold" aria-label={`Price level ${price} of 4`}>{"$".repeat(price)}</span></p>
        <p className="mt-3 flex-1 text-sm">{note}</p>
        <a className="mt-4 text-xs text-sea hover:underline" target="_blank" rel="noreferrer"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${area}, ${city.name}`)}`}>Map and opening hours</a>
      </div>
    </li>
  );
}

/** Photo cards of well-known places; with several cities, a row of buttons switches between them. */
export default function Venues({ cities, kind }: { cities: City[]; kind: Kind }) {
  const [slug, setSlug] = useState(cities[0]?.slug ?? "");
  const city = cities.find((c) => c.slug === slug) ?? cities[0];
  const attractions = useApi<{ attractions: Attraction[] }>(city ? `/cities/${city.slug}` : null).data?.attractions.filter((a) => a.city === city.slug) ?? [];
  const list = city ? VENUES[city.slug]?.[kind] ?? [] : [];
  if (!city || !list.length) return null;
  return (
    <div className="mt-6">
      {cities.length > 1 && <div role="group" aria-label="City" className="mb-5 flex flex-wrap gap-2">
        {cities.map((c) => <button key={c.slug} type="button" className="chip" aria-pressed={c.slug === city.slug} onClick={() => setSlug(c.slug)}>{c.name}</button>)}
      </div>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((v, i) => <Card key={`${city.slug}-${v[0]}`} venue={v} city={city} backup={attractions.length ? attractions[i % attractions.length].wiki : undefined} />)}
      </ul>
      {kind === "stay" && <dl className="mt-6 flex flex-wrap gap-2 text-sm">
        {STAY_RATES.map(([label, rate]) => <div key={label} className="rounded-sm border border-white/10 px-3 py-2"><dt className="text-xs text-muted">{label}</dt><dd>≈ {usd(Math.round(rate * city.cost_index))} a night</dd></div>)}
      </dl>}
      <p className="mt-4 text-xs text-muted">
        {kind === "stay" ? "Nightly figures are planning estimates, not these hotels' rates. " : ""}
        {kind === "night" ? "The U.S. drinking age is 21, and many venues check ID. " : ""}
        A hand-picked list, not live listings. Check that a place is open before you go.
      </p>
    </div>
  );
}
