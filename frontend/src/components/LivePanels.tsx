"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import { searchPlaces } from "@/lib/overpass";

type Live<T> = { available: boolean; message?: string; source?: string } & T;
const WMO = (c: number) => (c === 0 ? "Clear" : c < 4 ? "Cloudy" : c < 50 ? "Fog" : c < 70 ? "Rain" : c < 80 ? "Snow" : c < 90 ? "Showers" : "Storms");

export function Weather({ slug }: { slug: string }) {
  const { data } = useApi<Live<{ days?: { date: string; code: number; high_f: number; low_f: number; rain_pct: number }[] }>>(`/cities/${slug}/weather`);
  if (!data) return <div className="h-24 animate-pulse bg-surface" />;
  if (!data.available) return <p className="text-sm text-muted">Forecast unavailable. {data.message}</p>;
  return (
    <div>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-7">{data.days!.map((d) => (
        <li key={d.date} className="panel p-3 text-center"><p className="text-[11px] text-muted">{new Date(d.date + "T12:00").toLocaleDateString("en-US", { weekday: "short" })}</p>
          <p className="my-1 text-xs">{WMO(d.code)}</p><p className="font-display text-lg">{Math.round(d.high_f)}°</p><p className="text-[11px] text-muted">{Math.round(d.low_f)}° · {d.rain_pct ?? 0}%</p></li>))}</ul>
      <p className="mt-2 text-[11px] text-muted">Live 7-day forecast (°F) from {data.source}.</p>
    </div>
  );
}

export type OsmPlace = { osm_id: string; name: string; kind: string; lat: number; lon: number; cuisine?: string; website?: string | null; stars?: string };

export function Nearby({ slug, kind, label, onPick }: { slug: string; kind: "hotels" | "restaurants" | "nightlife"; label: string; onPick?: (p: OsmPlace) => void }) {
  const [on, setOn] = useState(false);
  const city = useApi<{ lat: number; lon: number }>(on ? `/cities/${slug}` : null).data;
  const { data, isFetching, error, refetch } = useQuery<Live<{ items?: OsmPlace[] }>>({
    queryKey: ["nearby", slug, kind], enabled: on && !!city, staleTime: 3_600_000, retry: false,
    queryFn: async () => {
      try {
        return { available: true, source: "OpenStreetMap contributors", items: await searchPlaces(city!.lat, city!.lon, kind) };
      } catch (direct) {
        // Last resort: let the ROAM server try (it may have a cached or self-hosted source).
        const server = await api<Live<{ items?: OsmPlace[] }>>(`/cities/${slug}/nearby/${kind}`);
        return server.available ? server : { available: false, message: `The map search servers did not answer. ${(direct as Error).message}.` };
      }
    },
  });
  return (
    <div>
      {!on && <button className="btn-line" onClick={() => setOn(true)}>{label}</button>}
      {isFetching && <p className="text-sm text-muted">Searching OpenStreetMap…</p>}
      {!isFetching && ((data && !data.available) || error) && (
        <p className="text-sm text-muted">{data?.message ?? error?.message} <button type="button" className="text-gold underline" onClick={() => refetch()}>Search again</button></p>)}
      {data?.available && !data.items!.length && <p className="text-sm text-muted">OpenStreetMap lists none within 3 km of the city centre.</p>}
      {data?.available && (<>
        <ul className="max-h-72 divide-y divide-white/10 overflow-auto">{data.items!.map((p) => (
          <li key={p.osm_id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span>{p.name} <span className="text-[11px] text-muted">{(p.cuisine ?? p.kind).replace(/[_;]/g, " ")}{p.stars ? ` · ${p.stars}★` : ""}</span></span>
            <span className="flex gap-3 text-xs">{p.website && <a className="text-sea" href={p.website} target="_blank" rel="noreferrer">Website</a>}{onPick && <button className="text-gold" onClick={() => onPick(p)}>Choose</button>}</span>
          </li>))}</ul>
        <p className="mt-2 text-[11px] text-muted">Real listings from {data.source}. No rates or availability are implied; check with the venue.</p>
      </>)}
    </div>
  );
}
