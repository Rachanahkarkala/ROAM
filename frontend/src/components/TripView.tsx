"use client";
import { ArrowDown, ArrowUp, Plane, Car, Train, Bus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import MapView, { DEFAULTS, type Point, type Route } from "./MapView";
import { VENUES } from "@/lib/venues";
import Photo from "./Photo";
import { useApi } from "@/lib/api";
import { fee, move, titleCase, usd } from "@/lib/format";
import type { Attraction, Day, Itinerary, Restaurant } from "@/lib/types";

const ICON: Record<string, typeof Car> = { flight: Plane, car: Car, train: Train, bus: Bus };

export function tripGeometry(trip: Itinerary, day: number | null) {
  const routes: Route[] = [];
  const stops: Point[] = [];
  const points: Point[] = [];
  trip.days.forEach((d) => {
    if (d.travel) routes.push({ day: d.number, mode: d.travel.mode, coordinates: d.travel.geometry.coordinates });
    const local: [number, number][] = [[d.base.lon, d.base.lat], ...d.activities.map((a) => [a.lon, a.lat] as [number, number])];
    if (d.number === day && local.length > 1) routes.push({ day: d.number, mode: "local", coordinates: [...local, local[0]] });
    if (stops.at(-1)?.id !== d.base.slug) stops.push({ id: d.base.slug, name: d.base.name, lat: d.base.lat, lon: d.base.lon, kind: "city" });
    if (day === null || day === d.number) {
      d.activities.forEach((a) => points.push({ id: `a${a.id}`, name: a.name, lat: a.lat, lon: a.lon, kind: "attraction" }));
      if (d.hotel.lat && d.hotel.lon) points.push({ id: `h${d.number}`, name: d.hotel.name!, lat: d.hotel.lat, lon: d.hotel.lon, kind: "hotel" });
    }
  });
  const sel = trip.days.find((d) => d.number === day);
  const bounds: [number, number][] = sel
    ? [[sel.base.lon, sel.base.lat], ...sel.activities.map((a) => [a.lon, a.lat] as [number, number]), ...(sel.travel?.geometry.coordinates ?? [])]
    : stops.map((s) => [s.lon, s.lat]);
  return { routes, stops, points, bounds };
}

export function TripMap({ trip, day, className, onPick }: { trip: Itinerary; day: number | null; className?: string; onPick?: (p: Point) => void }) {
  const g = useMemo(() => tripGeometry(trip, day), [trip, day]);
  const [play, setPlay] = useState(1);
  const [threeD, setThreeD] = useState(false);
  const [info, setInfo] = useState<Point | null>(null);
  const options = useMemo(() => ({ ...DEFAULTS, terrain: threeD }), [threeD]);
  return (
    <div className={`relative ${className ?? ""}`}>
      <MapView className="absolute inset-0 h-full" options={options} labels={false} {...g} activeDay={day} animateRoute={play} onPoint={(p) => { setInfo(p); onPick?.(p); }} />
      <div className="absolute left-2 top-2 z-10 flex gap-2">
        <button className="glass chip" onClick={() => setPlay((n) => n + 1)}>Replay route</button>
        <button className="glass chip" aria-pressed={threeD} onClick={() => setThreeD(!threeD)}>3D terrain</button>
      </div>
      {info && <button className="glass absolute bottom-8 left-2 z-10 px-4 py-2 text-left text-sm" onClick={() => setInfo(null)}><span className="eyebrow block">{info.kind}</span>{info.name} ✕</button>}
    </div>
  );
}

export function Summary({ trip }: { trip: Itinerary }) {
  const o = trip.overview, b = trip.budget;
  return (
    <div>
      <dl className="grid grid-cols-2 gap-px border border-white/10 bg-white/10 sm:grid-cols-3 lg:grid-cols-6">
        {[["Days", o.days], ["Region", o.regions.join(", ")], ["Starts", o.start], ["Hotel stops", o.hotels], ["Distance", `${o.distance_km.toLocaleString()} km`], ["Estimated total", usd(o.total_usd)]].map(([k, v]) => <div key={k} className="bg-deep p-3"><dt className="eyebrow">{k}</dt><dd className="mt-1 font-display text-lg leading-tight">{v}</dd></div>)}
      </dl>
      <p className="mt-2 text-xs text-muted">{b.basis}</p>
      {trip.warnings.length > 0 && <ul role="status" className="mt-3 space-y-1 border-l-2 border-gold pl-3 text-sm text-gold">{trip.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
    </div>
  );
}

export function Budget({ trip }: { trip: Itinerary }) {
  const b = trip.budget, max = Math.max(1, ...Object.values(b.breakdown));
  return (
    <section aria-label="Budget breakdown" className="panel p-4">
      <h2 className="text-xl">Budget</h2>
      <ul className="mt-3 space-y-2">{Object.entries(b.breakdown).map(([k, v]) => <li key={k} className="text-xs"><span className="flex justify-between"><span>{titleCase(k)}</span><span>{usd(v)}</span></span><span className="mt-1 block h-1 bg-white/10"><span className="block h-1 bg-gold" style={{ width: `${(v / max) * 100}%` }} /></span></li>)}</ul>
      <p className="mt-3 flex justify-between font-display text-lg"><span>Total</span><span>{usd(b.total)}</span></p>
      {b.limit && <p className={`text-xs ${b.over_by ? "text-red-300" : "text-moss"}`}>{b.over_by ? `${usd(b.over_by)} over` : `${usd(b.limit - b.total)} under`} your {usd(b.limit)} budget</p>}
      {b.adjustments.map((a, i) => <p key={i} className="mt-1 text-[11px] text-muted">{a}</p>)}
    </section>
  );
}

export function DayPlan({ day, edit, busy }: { day: Day; edit?: (op: Record<string, unknown>) => void; busy?: boolean }) {
  const restaurants = useApi<{ restaurants: Restaurant[] }>(edit ? `/cities/${day.base.slug}` : null).data;
  const all = useApi<Attraction[]>(edit ? "/attractions" : null).data ?? [];
  const nearby = all.filter((a) => !day.activities.some((x) => x.id === a.id) && Math.hypot(a.lat - day.base.lat, a.lon - day.base.lon) < 2.5);
  const t = day.travel, Icon = t ? ICON[t.mode] ?? Car : Car;
  const ids = day.activities.map((a) => a.id);
  return (
    <section aria-label={`Day ${day.number}`} className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><p className="eyebrow">Day {day.number}{day.date ? ` · ${new Date(day.date + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}` : ""}</p><h2 className="text-3xl">{day.base.name}</h2><p className="text-xs text-muted">Starting from {day.from} · {day.active_hours} h planned · {usd(day.costs.total)} estimated</p></div>
        {edit && <button className="chip inline-flex items-center gap-1" disabled={busy} onClick={() => edit({ type: "regenerate_day", day: day.number })}><RefreshCw size={12} /> Regenerate day</button>}
      </header>
      {t && <div className="panel flex gap-3 p-3 text-sm"><Icon className="mt-0.5 shrink-0 text-sea" size={18} /><div><p>{t.from} → {t.to} by {t.mode}: about {t.hours} h, {t.km.toLocaleString()} km, {t.cost ? usd(t.cost) : "fuel and rental in budget"}</p><p className="text-[11px] text-muted">{t.basis}{t.mode === "flight" ? "; includes airport time, fare not quoted" : ""}{t.note ? `. ${t.note}` : ""}</p></div></div>}
      {day.free_time && <p className="panel p-4 text-sm text-muted">{day.free_time}</p>}
      <ol className="space-y-3">{day.activities.map((a, i) => (
        <li key={a.id} className="panel grid grid-cols-[6.5rem_1fr] sm:grid-cols-[10rem_1fr]">
          <Photo wiki={a.wiki} alt={a.name} className="h-full min-h-32" credit={false} />
          <div className="p-3">
            <p className="eyebrow">{a.slot} · {a.start}–{a.end}</p><h3 className="text-lg">{a.name}</h3>
            <p className="text-xs text-muted">{a.description}. {a.why}</p>
            <p className="mt-1 text-[11px] text-muted">{a.hours_needed} h · {fee(a.fee_usd)} · {a.lat.toFixed(3)}, {a.lon.toFixed(3)} · hours not verified</p>
            {edit && <div className="no-print mt-2 flex gap-3 text-muted">
              <button aria-label={`Move ${a.name} earlier`} disabled={busy || i === 0} onClick={() => edit({ type: "reorder", day: day.number, ids: move(ids, i, -1) })}><ArrowUp size={15} /></button>
              <button aria-label={`Move ${a.name} later`} disabled={busy || i === ids.length - 1} onClick={() => edit({ type: "reorder", day: day.number, ids: move(ids, i, 1) })}><ArrowDown size={15} /></button>
              <button aria-label={`Remove ${a.name}`} disabled={busy} onClick={() => edit({ type: "remove_activity", day: day.number, id: a.id })}><Trash2 size={15} /></button>
            </div>}
          </div>
        </li>))}</ol>
      {edit && <select aria-label="Add a place to this day" className="field no-print" value="" disabled={busy} onChange={(e) => e.target.value && edit({ type: "add_activity", day: day.number, id: Number(e.target.value) })}><option value="">Add a place to this day…</option>{nearby.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}
      <div className="panel p-4"><h3 className="text-lg">Eating</h3>
        {(["breakfast", "lunch", "dinner"] as const).map((m) => {
          const meal = day.meals[m], options = restaurants?.restaurants?.filter((r) => r.meal === m) ?? [];
          return <div key={m} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span><span className="inline-block w-20 text-muted">{titleCase(m)}</span>{meal.name ? `${meal.name} · ${meal.specialty}` : `Try ${meal.specialty} somewhere local`}</span>
            {edit && options.length > 1 && <select aria-label={`Replace ${m}`} className="field no-print w-auto py-1 text-xs" value={meal.id ?? ""} onChange={(e) => edit({ type: "set_restaurant", day: day.number, meal: m, id: Number(e.target.value) })}>{options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}</div>;
        })}
        {day.nightlife && <p className="mt-3 text-sm"><span className="inline-block w-20 text-muted">Evening</span>{day.nightlife} (21+ where alcohol is served)</p>}
      </div>
      {day.hotel.est_price_per_night !== null && <div className="panel p-4"><h3 className="text-lg">Stay</h3>
        <p className="text-sm">{day.hotel.name ?? `Choose a ${day.hotel.category} stay in ${day.base.name}`}</p>
        <p className="text-xs text-muted">≈ {usd(day.hotel.est_price_per_night)} per room or bed per night (estimate, not a live rate; availability not checked){day.hotel.km_to_stops !== null ? ` · about ${day.hotel.km_to_stops} km from today's stops` : ""}</p>
        {day.hotel.website && <a className="text-xs text-sea" href={day.hotel.website} target="_blank" rel="noreferrer">Hotel website ↗</a>}
        {edit && <select aria-label="Change hotel" className="field no-print mt-3 w-auto py-1 text-xs" value="" onChange={(e) => e.target.value && edit({ type: "set_hotel", day: day.number, name: e.target.value })}>
          <option value="">Change hotel…</option>{(VENUES[day.base.slug]?.stay ?? []).map(([name, area]) => <option key={name} value={name}>{name} ({area})</option>)}
        </select>}
      </div>}
      {day.warnings.map((w) => <p key={w} className="text-sm text-gold">{w}</p>)}
    </section>
  );
}
