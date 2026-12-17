"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Building2, Maximize, Minus, Mountain, Plus, RotateCcw, Route as RouteIcon, Satellite, Search, Trees, Landmark, MapPin, X, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as MLMap } from "maplibre-gl";
import MapView, { DEFAULTS, US_VIEW, type MapOptions, type Point, type Route } from "./MapView";
import Photo from "./Photo";
import { STATE_PHOTO } from "@/lib/photos";
import SaveButton from "./SaveButton";
import { useApi } from "@/lib/api";
import { useStore } from "@/lib/store";
import type { Attraction, City, State } from "@/lib/types";

type Hit = { kind: "state" | "city" | "attraction"; ref: string | number; name: string; detail: string; lat: number | null; lon: number | null };
type Selection = { type: "state"; abbr: string } | { type: "city"; slug: string } | { type: "attraction"; id: number } | null;

export default function Explorer({ className = "" }: { className?: string }) {
  const states = useApi<State[]>("/states");
  const cities = useApi<City[]>("/cities").data;
  const attractions = useApi<Attraction[]>("/attractions").data;
  const [options, setOptions] = useState<MapOptions>(DEFAULTS);
  const [sel, setSel] = useState<Selection>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ lon: number; lat: number; zoom?: number; pitch?: number } | null>(null);
  const [q, setQ] = useState("");
  const map = useRef<MLMap | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const { trip, wanted, toggleWanted } = useStore();
  const hits = useApi<Hit[]>(q.trim().length >= 2 ? `/search?q=${encodeURIComponent(q.trim())}` : null).data ?? [];
  const byAbbr = useMemo(() => Object.fromEntries((states.data ?? []).map((s) => [s.abbr, s])), [states.data]);

  const points = useMemo<Point[]>(() => [
    ...(cities ?? []).map((c) => ({ id: `c:${c.slug}`, lon: c.lon, lat: c.lat, name: c.name, kind: "city" as const })),
    ...(attractions ?? []).map((a) => ({ id: `a:${a.id}`, lon: a.lon, lat: a.lat, name: a.name, kind: a.categories.includes("National parks") ? ("park" as const) : ("attraction" as const) })),
  ], [cities, attractions]);
  const routes = useMemo<Route[]>(() => (trip?.days ?? []).filter((d) => d.travel).map((d) => ({ day: d.number, mode: d.travel!.mode, coordinates: d.travel!.geometry.coordinates })), [trip]);

  const goCity = (slug: string) => {
    const c = cities?.find((x) => x.slug === slug);
    if (c) { setSel({ type: "city", slug }); setFocus({ lon: c.lon, lat: c.lat, zoom: 11, pitch: options.terrain ? 60 : 40 }); }
  };
  const goAttraction = (id: number) => {
    const a = attractions?.find((x) => x.id === id);
    if (a) { setSel({ type: "attraction", id }); setFocus({ lon: a.lon, lat: a.lat, zoom: a.categories.includes("National parks") ? 10 : 14.5, pitch: 55 }); }
  };
  const choose = (h: Hit) => {
    setQ("");
    if (h.kind === "state") setSel({ type: "state", abbr: String(h.ref) });
    else if (h.kind === "city") goCity(String(h.ref));
    else goAttraction(Number(h.ref));
  };
  const reset = () => { setSel(null); setFocus(null); map.current?.flyTo({ ...US_VIEW, duration: 1400 }); };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const toggle = (k: keyof MapOptions) => setOptions((o) => ({ ...o, [k]: !o[k] }));
  const is3d = options.terrain;
  const controls: [string, React.ReactNode, () => void, boolean?][] = [
    ["Zoom in", <Plus key="i" size={16} />, () => map.current?.zoomIn()],
    ["Zoom out", <Minus key="o" size={16} />, () => map.current?.zoomOut()],
    ["Reset camera", <RotateCcw key="r" size={16} />, reset],
    [is3d ? "Switch to 2D" : "Switch to 3D", <Box key="3" size={16} />, () => { setOptions((o) => ({ ...o, terrain: !is3d, buildings: true })); map.current?.easeTo({ pitch: is3d ? 0 : 60, bearing: is3d ? 0 : -15, duration: 900 }); }, is3d],
    ["Terrain", <Mountain key="t" size={16} />, () => toggle("terrain"), options.terrain],
    ["Satellite imagery", <Satellite key="s" size={16} />, () => toggle("satellite"), options.satellite],
    ["Street map", <MapIcon key="m" size={16} />, () => toggle("streets"), options.streets],
    ["3D buildings", <Building2 key="b" size={16} />, () => toggle("buildings"), options.buildings],
    ["Cities", <MapPin key="c" size={16} />, () => toggle("cities"), options.cities],
    ["National parks", <Trees key="p" size={16} />, () => toggle("parks"), options.parks],
    ["Attractions", <Landmark key="a" size={16} />, () => toggle("attractions"), options.attractions],
    ["Travel routes", <RouteIcon key="rt" size={16} />, () => toggle("routes"), options.routes],
    ["Full screen", <Maximize key="f" size={16} />, () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())],
  ];

  const hovered = hover && !sel ? byAbbr[hover] : null;
  return (
    <div ref={root} className={`relative overflow-hidden bg-night ${className}`}>
      <MapView className="absolute inset-0 h-full" points={points} routes={routes} options={options} focus={focus}
        selectedState={sel?.type === "state" ? sel.abbr : null} onReady={(m) => (map.current = m)} onHover={setHover}
        onState={(abbr) => abbr && setSel({ type: "state", abbr })}
        onPoint={(p) => (p.id.startsWith("c:") ? goCity(p.id.slice(2)) : goAttraction(Number(p.id.slice(2))))} />

      <div className="absolute left-3 right-14 top-3 z-10 max-w-sm">
        <div className="glass flex items-center gap-2 px-3">
          <Search size={15} className="text-gold" />
          <input aria-label="Search states, cities, parks and landmarks" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && hits[0] && choose(hits[0])}
            placeholder="Search states, cities, parks, landmarks" className="w-full bg-transparent py-3 text-sm outline-none" />
        </div>
        {q.trim().length >= 2 && (
          <ul className="glass mt-1 max-h-72 overflow-auto">
            {hits.length === 0 && <li className="p-3 text-xs text-muted">No matches yet.</li>}
            {hits.map((h) => <li key={h.kind + h.ref}><button className="w-full px-3 py-2 text-left hover:bg-white/10" onClick={() => choose(h)}><span className="block text-sm">{h.name}</span><span className="text-[11px] text-muted">{h.detail}</span></button></li>)}
          </ul>
        )}
      </div>

      <div className="glass absolute right-3 top-3 z-10 flex max-h-[calc(100%-1.5rem)] flex-col overflow-auto" role="toolbar" aria-label="Map controls">
        {controls.map(([label, icon, run, on]) => (
          <button key={label} title={label} aria-label={label} aria-pressed={on} onClick={run} className={`grid h-9 w-9 shrink-0 place-items-center hover:bg-white/10 ${on ? "text-gold" : "text-muted"}`}>{icon}</button>
        ))}
      </div>

      {states.isError && <p role="alert" className="glass absolute bottom-10 left-3 p-3 text-xs">The ROAM API is not reachable, so destinations cannot load.</p>}

      <AnimatePresence>
        {hovered && (
          <motion.div key="hover" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass pointer-events-none absolute bottom-10 left-3 z-10 hidden w-72 md:block">
            <Photo wiki={wikiState(hovered)} alt={hovered.name} className="h-32" credit={false} />
            <div className="p-4"><p className="eyebrow">{hovered.region}</p><h3 className="text-xl">{hovered.name}</h3><p className="mt-1 text-xs text-muted">{hovered.geography}</p></div>
          </motion.div>
        )}
        {sel && (
          <motion.aside key="panel" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} aria-label="Destination panel"
            className="glass absolute inset-x-0 bottom-0 z-20 max-h-[55%] overflow-auto md:inset-x-auto md:bottom-3 md:left-3 md:top-[4.5rem] md:max-h-none md:w-96">
            <button aria-label="Close panel" onClick={() => setSel(null)} className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-1.5"><X size={15} /></button>
            {sel.type === "state" && byAbbr[sel.abbr] && (() => {
              const s = byAbbr[sel.abbr];
              return (<>
                <Photo wiki={wikiState(s)} alt={s.name} className="h-40" />
                <div className="p-5">
                  <p className="eyebrow">{s.region} · best {s.best_season}</p>
                  <h2 className="text-3xl">{s.name}</h2><p className="mt-1 font-display italic text-gold">{s.tagline}</p>
                  <p className="mt-3 text-sm text-muted">{s.geography}. {s.history}.</p>
                  <h3 className="eyebrow mt-5">Cities</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">{cities?.filter((c) => c.state === s.abbr).map((c) => <li key={c.slug}><button className="chip" onClick={() => goCity(c.slug)}>{c.name}</button></li>)}</ul>
                  <h3 className="eyebrow mt-5">Featured places</h3>
                  <ul className="mt-2 divide-y divide-white/10">{attractions?.filter((a) => a.state === s.abbr).slice(0, 5).map((a) => <li key={a.id}><button className="w-full py-2 text-left text-sm hover:text-gold" onClick={() => goAttraction(a.id)}>{a.name}</button></li>)}</ul>
                  <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-gold" href={`/states/${s.abbr}`}>Explore {s.name}</Link><SaveButton kind="state" refId={s.abbr} /></div>
                </div>
              </>);
            })()}
            {sel.type === "city" && cities?.filter((c) => c.slug === sel.slug).map((c) => (
              <div key={c.slug}>
                <Photo wiki={c.wiki} alt={c.name} className="h-40" />
                <div className="p-5">
                  <p className="eyebrow">{byAbbr[c.state]?.name} · {c.lat.toFixed(3)}°, {c.lon.toFixed(3)}°</p><h2 className="text-3xl">{c.name}</h2><p className="mt-2 text-sm text-muted">{c.blurb}</p>
                  <h3 className="eyebrow mt-4">Major attractions</h3>
                  <ul className="mt-1">{attractions?.filter((a) => a.city === c.slug).slice(0, 6).map((a) => <li key={a.id}><button className="py-1 text-left text-sm hover:text-gold" onClick={() => goAttraction(a.id)}>{a.name}</button></li>)}</ul>
                  <h3 className="eyebrow mt-4">Nearby destinations</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">{[...cities].filter((x) => x.slug !== c.slug).sort((a, b) => Math.hypot(a.lat - c.lat, a.lon - c.lon) - Math.hypot(b.lat - c.lat, b.lon - c.lon)).slice(0, 3).map((x) => <li key={x.slug}><button className="chip" onClick={() => goCity(x.slug)}>{x.name}</button></li>)}</ul>
                  <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-gold" href={`/cities/${c.slug}`}>Full guide</Link>
                    <button className="chip" aria-pressed={wanted.includes(c.slug)} onClick={() => toggleWanted(c.slug)}>{wanted.includes(c.slug) ? "In trip ideas" : "Add to trip"}</button></div>
                </div>
              </div>
            ))}
            {sel.type === "attraction" && attractions?.filter((a) => a.id === sel.id).map((a) => (
              <div key={a.id}>
                <Photo wiki={a.wiki} alt={a.name} className="h-44" />
                <div className="p-5"><p className="eyebrow">{a.categories.join(" · ")}</p><h2 className="text-2xl">{a.name}</h2><p className="mt-2 text-sm text-muted">{a.description}. Allow about {a.hours_needed} h.</p>
                  <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-line" href={`/cities/${a.city}`}>City guide</Link><SaveButton kind="attraction" refId={a.id} /></div></div>
              </div>
            ))}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

export const wikiState = (s: { abbr: string; name: string }) => [STATE_PHOTO[s.abbr] ?? `${s.name} landscape`];
