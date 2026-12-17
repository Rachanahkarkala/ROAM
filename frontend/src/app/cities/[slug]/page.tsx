"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import AttractionList from "@/components/AttractionList";
import { Nearby, Weather } from "@/components/LivePanels";
import MapView, { type Point } from "@/components/MapView";
import Photo from "@/components/Photo";
import SaveButton from "@/components/SaveButton";
import { useApi } from "@/lib/api";
import { BUDGET_DAY, usd } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Attraction, City, Restaurant, State } from "@/lib/types";

type Detail = City & { state_info: State; attractions: Attraction[]; restaurants: Restaurant[]; nearby: (City & { km: number })[] };

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  const { data: c, error } = useApi<Detail>(`/cities/${slug}`);
  const { wanted, toggleWanted } = useStore();
  const [focus, setFocus] = useState<{ lon: number; lat: number; zoom: number; pitch: number } | null>(null);
  const points = useMemo<Point[]>(() => (c?.attractions ?? []).map((a) => ({ id: String(a.id), lon: a.lon, lat: a.lat, name: a.name, kind: a.categories.includes("National parks") ? "park" : "attraction" })), [c]);
  const bounds = useMemo(() => (c ? ([[c.lon, c.lat], ...c.attractions.filter((a) => a.city === c.slug).map((a) => [a.lon, a.lat])] as [number, number][]) : null), [c]);

  if (error) return <p className="wrap py-32">{(error as Error).message}</p>;
  if (!c) return <div className="h-[70vh] animate-pulse bg-deep" />;
  const here = c.attractions.filter((a) => a.city === c.slug);
  const g = c.guide;
  const lists: [string, string[] | undefined][] = [["Neighbourhoods", g.neighbourhoods], ["Hidden gems", g.hidden_gems], ["Shopping", g.shopping], ["Nightlife (21+ where alcohol is served)", g.nightlife], ["Rooftops", g.rooftops], ["Day trips", g.day_trips]];
  return (
    <article>
      <header className="relative flex min-h-[78dvh] items-end">
        <div className="absolute inset-0"><Photo wiki={c.wiki} alt={`${c.name} view`} className="h-full" wide /></div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night via-night/50 to-transparent" />
        <div className="wrap relative w-full pb-12 pt-40">
          <p className="eyebrow"><Link href={`/states/${c.state}`}>{c.state_info.name}</Link> · {c.lat.toFixed(2)}°, {c.lon.toFixed(2)}°</p>
          <h1 className="mt-4 text-5xl sm:text-7xl">{c.name}</h1><p className="mt-4 max-w-xl font-display text-xl">{c.blurb}.</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <button className="btn-gold" onClick={() => toggleWanted(c.slug)}>{wanted.includes(c.slug) ? "In your trip ideas" : "Add to trip"}</button>
            <Link className="btn-line" href="/plan">Plan</Link><SaveButton kind="city" refId={c.slug} /><SaveButton kind="city" refId={c.slug} list="favourite" />
          </div>
        </div>
      </header>
      <div className="wrap space-y-20 py-16">
        <dl className="grid gap-6 border-y border-white/10 py-6 md:grid-cols-4">
          {[["Best season", c.state_info.best_season], ["Climate", c.state_info.climate], ["Moderate day, per person", `≈ ${usd(BUDGET_DAY.moderate * (0.6 + 0.4 * c.cost_index))} estimate`], ["Getting around", g.transit ?? "Plan on a car or rideshare."]].map(([k, v]) => <div key={k}><dt className="eyebrow">{k}</dt><dd className="mt-2 text-sm">{v}</dd></div>)}
        </dl>
        <section><h2 className="mb-6 text-4xl">On the map</h2><MapView className="h-[28rem]" points={points} bounds={bounds} focus={focus} onPoint={(p) => setFocus({ lon: p.lon, lat: p.lat, zoom: 14, pitch: 50 })} /></section>
        <section><h2 className="mb-8 text-4xl">Major attractions, museums and landmarks</h2><AttractionList items={here} onLocate={(a) => setFocus({ lon: a.lon, lat: a.lat, zoom: 14.5, pitch: 55 })} /></section>
        {lists.some(([, v]) => v) && <section className="grid gap-10 md:grid-cols-3">{lists.filter(([, v]) => v).map(([k, v]) => <div key={k}><p className="eyebrow">{k}</p><ul className="mt-3 space-y-1.5 font-display text-lg">{v!.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</section>}
        <section><h2 className="text-4xl">Eat</h2><p className="my-4 text-muted">Regional dishes: {c.state_info.dishes.join(", ")}.</p>
          <ul className="grid gap-x-10 md:grid-cols-2">{c.restaurants.map((r) => <li key={r.id} className="border-b border-white/10 py-3"><p className="font-display text-lg">{r.name} <span className="text-xs text-gold">{"$".repeat(r.price_tier)}</span></p><p className="text-sm text-muted">{r.kind} · {r.meal} · {r.specialty}</p></li>)}</ul>
          <div className="mt-5 grid gap-6 md:grid-cols-2"><Nearby slug={c.slug} kind="restaurants" label="Live restaurant search" /><Nearby slug={c.slug} kind="nightlife" label="Live bar and club search" /></div>
        </section>
        <section><h2 className="mb-5 text-4xl">Stay and weather</h2><div className="mb-8"><Nearby slug={c.slug} kind="hotels" label="Find real places to stay" /></div><Weather slug={c.slug} /></section>
        <section><h2 className="text-4xl">Nearby destinations</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-4">{c.nearby.map((n) => <li key={n.slug}><Link href={`/cities/${n.slug}`}><Photo wiki={n.wiki} alt={n.name} className="h-40" /><h3 className="mt-3 text-xl">{n.name}</h3><p className="text-xs text-muted">{n.km.toLocaleString()} km away</p></Link></li>)}</ul>
        </section>
      </div>
    </article>
  );
}
