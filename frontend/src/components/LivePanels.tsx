"use client";
import { useApi } from "@/lib/api";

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
