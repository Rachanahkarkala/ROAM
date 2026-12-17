"use client";
import Link from "next/link";
import { useState } from "react";
import Photo from "@/components/Photo";
import SaveButton from "@/components/SaveButton";
import { useApi } from "@/lib/api";
import { BUDGET_DAY, usd } from "@/lib/format";
import type { Attraction, City } from "@/lib/types";

type Row = { slug: string; name: string; hotel_night_usd: number; food_day_usd: number; transit: string; attractions: number; highlights: string[]; nightlife: string[]; climate: string; best_season: string; character: string };

function Compare() {
  const cities = useApi<City[]>("/cities").data ?? [];
  const [a, setA] = useState("new-york");
  const [b, setB] = useState("chicago");
  const rows = useApi<Row[]>(`/compare?a=${a}&b=${b}`).data;
  const lines: [string, (r: Row) => string][] = [["Hotel night (estimate)", (r) => usd(r.hotel_night_usd)], ["Food per day (estimate)", (r) => usd(r.food_day_usd)], ["Transportation", (r) => r.transit], ["Curated attractions", (r) => `${r.attractions}: ${r.highlights.join(", ")}`], ["Nightlife", (r) => r.nightlife.join(", ") || "No curated guide"], ["Climate", (r) => r.climate], ["Best season", (r) => r.best_season], ["Character", (r) => r.character]];
  const pick = (v: string, set: (s: string) => void, label: string) => <select aria-label={label} className="field" value={v} onChange={(e) => set(e.target.value)}>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>;
  return (
    <section id="compare"><h2 className="text-4xl">Compare two cities</h2>
      <div className="mt-6 grid grid-cols-2 gap-4 md:pl-52">{pick(a, setA, "First city")}{pick(b, setB, "Second city")}</div>
      {rows && <div className="mt-2 overflow-x-auto"><table className="w-full text-sm"><tbody>{lines.map(([label, f]) => <tr key={label} className="border-b border-white/10 align-top"><th scope="row" className="w-52 py-3 text-left font-normal text-muted">{label}</th>{rows.map((r, i) => <td key={i} className="w-1/2 py-3 pr-4">{f(r)}</td>)}</tr>)}</tbody></table></div>}
    </section>
  );
}

function Calculator() {
  const [days, setDays] = useState(7), [people, setPeople] = useState(2), [tier, setTier] = useState<keyof typeof BUDGET_DAY>("moderate");
  return (
    <section id="calculator" className="panel p-6 sm:p-10"><h2 className="text-3xl">Budget calculator</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <label className="text-xs text-muted">Days<input className="field mt-1" type="number" min={1} max={30} value={days} onChange={(e) => setDays(Math.max(1, Math.min(30, +e.target.value || 1)))} /></label>
        <label className="text-xs text-muted">Travellers<input className="field mt-1" type="number" min={1} max={12} value={people} onChange={(e) => setPeople(Math.max(1, Math.min(12, +e.target.value || 1)))} /></label>
        <label className="text-xs text-muted">Level<select className="field mt-1" value={tier} onChange={(e) => setTier(e.target.value as keyof typeof BUDGET_DAY)}>{Object.keys(BUDGET_DAY).map((k) => <option key={k}>{k}</option>)}</select></label>
      </div>
      <p className="mt-6 font-display text-5xl text-gold" aria-live="polite">{usd(BUDGET_DAY[tier] * days * people)}</p>
      <p className="mt-2 text-xs text-muted">Rough on-the-ground estimate (lodging shared, food, local transport, sights). Excludes flights. The planner prices your actual route.</p>
    </section>
  );
}

export default function Page() {
  const { data, error } = useApi<{ slug: string; title: string; intro: string; items: Attraction[] }[]>("/collections");
  return (
    <div className="wrap space-y-24 py-16">
      <header><p className="eyebrow">Discover America</p><h1 className="mt-3 max-w-2xl text-5xl sm:text-6xl">Collections worth crossing a country for.</h1></header>
      {error && <p className="text-muted">{(error as Error).message}</p>}
      {data?.map((c) => (
        <section key={c.slug} id={c.slug} className="scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-3xl">{c.title}</h2><p className="text-muted">{c.intro}</p></div><SaveButton kind="collection" refId={c.slug} label="Save collection" /></div>
          <ul className="mt-5 flex snap-x gap-4 overflow-x-auto pb-3">{c.items.map((a, i) => <li key={a.id} className={`shrink-0 snap-start ${i === 0 ? "w-[28rem] max-w-[85vw]" : "w-72"}`}><Link href={`/cities/${a.city}`}><Photo wiki={a.wiki} alt={a.name} className="h-72" /><h3 className="mt-3 text-xl">{a.name}</h3><p className="text-xs text-muted">{a.description}</p></Link></li>)}</ul>
        </section>
      ))}
      <Compare /><Calculator />
    </div>
  );
}
