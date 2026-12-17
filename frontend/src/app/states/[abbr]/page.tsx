"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import AttractionList from "@/components/AttractionList";
import { wikiState } from "@/components/Explorer";
import { Nearby, Weather } from "@/components/LivePanels";
import MapView, { type Point } from "@/components/MapView";
import Photo from "@/components/Photo";
import SaveButton from "@/components/SaveButton";
import { api, useApi } from "@/lib/api";
import { BUDGET_DAY, usd } from "@/lib/format";
import type { Attraction, City, Restaurant, State } from "@/lib/types";

type Detail = State & { cities: City[]; attractions: Attraction[]; restaurants: Restaurant[]; related: { abbr: string; name: string; tagline: string }[] };
const SECTIONS = ["Overview", "Places", "Things to do", "Food", "Culture", "Nightlife", "Stay", "Practical"];
const ACTIVITY: [string, string[]][] = [["Hiking and outdoor adventure", ["Adventure", "Mountains"]], ["Sightseeing", ["Sightseeing", "Architecture", "Photography"]], ["Beaches and water", ["Beaches"]], ["Cultural experiences", ["Cultural experiences", "Museums", "Historical landmarks"]], ["Entertainment", ["Entertainment"]], ["Shopping and food", ["Shopping", "Food"]]];

export default function Page() {
  const { abbr } = useParams<{ abbr: string }>();
  const router = useRouter();
  const { data: s, error } = useApi<Detail>(`/states/${abbr}`);
  const parks = useApi<{ available: boolean; message?: string; parks?: { name: string; description: string; url: string }[] }>(`/states/${abbr}/parks`).data;
  const me = useApi("/auth/me").data;
  const [cat, setCat] = useState("All");
  const [focus, setFocus] = useState<{ lon: number; lat: number; zoom: number } | null>(null);
  useEffect(() => { if (me && s) api("/me/saved", { method: "PUT", body: { kind: "state", ref: s.abbr, list_name: "recent" } }).catch(() => {}); }, [me, s]);
  const points = useMemo<Point[]>(() => (s?.attractions ?? []).map((a) => ({ id: String(a.id), lon: a.lon, lat: a.lat, name: a.name, kind: a.categories.includes("National parks") ? "park" : "attraction" })), [s]);

  if (error) return <p className="wrap py-32">{(error as Error).message}</p>;
  if (!s) return <div className="h-[70vh] animate-pulse bg-deep" />;
  const cats = ["All", ...new Set(s.attractions.flatMap((a) => a.categories))];
  const nightlife = s.cities.filter((c) => c.guide.nightlife);
  const H = ({ id, title }: { id: string; title: string }) => <h2 id={id} className="scroll-mt-32 text-4xl">{title}</h2>;
  return (
    <article>
      <header className="relative h-[78dvh] min-h-[480px]">
        <Photo wiki={wikiState(s)} alt={`${s.name} landscape`} className="absolute inset-0 h-full" wide />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
        <div className="wrap absolute inset-x-0 bottom-10">
          <p className="eyebrow">{s.region} · capital {s.capital} · best {s.best_season}</p>
          <h1 className="mt-3 text-6xl sm:text-8xl">{s.name}</h1><p className="mt-3 max-w-xl font-display text-2xl italic">{s.tagline}</p>
          <div className="mt-5 flex gap-2"><SaveButton kind="state" refId={s.abbr} /><SaveButton kind="state" refId={s.abbr} list="favourite" /></div>
        </div>
      </header>
      <nav aria-label="Sections" className="sticky top-16 z-30 overflow-x-auto border-b border-white/10 bg-night/95">
        <ul className="wrap flex gap-7 py-3">{SECTIONS.map((x) => <li key={x}><a className="whitespace-nowrap text-xs uppercase tracking-[0.16em] text-muted hover:text-gold" href={`#${x.replace(/ /g, "-")}`}>{x}</a></li>)}</ul>
      </nav>
      <div className="wrap space-y-24 py-16">
        <section className="grid gap-10 lg:grid-cols-2">
          <div><H id="Overview" title={`The lay of ${s.name}`} />
            <p className="mt-5 font-display text-xl leading-relaxed">{s.geography}. {s.fact}.</p>
            <dl className="mt-6 grid grid-cols-[8rem_1fr] gap-y-3 text-sm">
              <dt className="text-muted">Population</dt><dd>{s.population_m} million (2020 Census)</dd>
              <dt className="text-muted">Climate</dt><dd>{s.climate}</dd>
              <dt className="text-muted">Major cities</dt><dd className="flex flex-wrap gap-2">{s.cities.map((c) => <Link key={c.slug} className="chip" href={`/cities/${c.slug}`}>{c.name}</Link>)}</dd>
            </dl>
          </div>
          <MapView className="h-96" points={points} selectedState={s.abbr} focus={focus} onPoint={(p) => setFocus({ lon: p.lon, lat: p.lat, zoom: 11 })} />
        </section>
        <section><H id="Places" title="Places to visit" />
          <div className="my-6 flex flex-wrap gap-2">{cats.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
          <AttractionList items={s.attractions.filter((a) => cat === "All" || a.categories.includes(cat))} onLocate={(a) => { setFocus({ lon: a.lon, lat: a.lat, zoom: 12 }); document.getElementById("Overview")?.scrollIntoView(); }} />
        </section>
        <section><H id="Things-to-do" title="Things to do" />
          <dl className="mt-8 divide-y divide-white/10">{ACTIVITY.map(([label, cs]) => { const m = s.attractions.filter((a) => a.categories.some((c) => cs.includes(c))); return m.length ? <div key={label} className="grid gap-2 py-5 md:grid-cols-[18rem_1fr]"><dt className="font-display text-xl text-gold">{label}</dt><dd className="text-muted">{m.map((a) => a.name).join(" · ")}</dd></div> : null; })}</dl>
        </section>
        <section><H id="Food" title="At the table" />
          <p className="mt-5 text-muted">Dishes to look for: <span className="text-ivory">{s.dishes.join(", ")}</span>.</p>
          {s.restaurants.length > 0 && <ul className="mt-6 grid gap-x-10 md:grid-cols-2">{s.restaurants.map((r) => <li key={r.id} className="border-b border-white/10 py-3"><p className="font-display text-lg">{r.name} <span className="text-xs text-gold">{"$".repeat(r.price_tier)}</span></p><p className="text-sm text-muted">{r.kind} · {r.specialty}</p></li>)}</ul>}
          <div className="mt-6">{s.cities[0] && <Nearby slug={s.cities[0].slug} kind="restaurants" label={`Find cafés and restaurants in ${s.cities[0].name}`} />}</div>
        </section>
        <section><H id="Culture" title="Culture and history" />
          <div className="mt-6 grid gap-8 md:grid-cols-2">{[["History", s.history], ["Indigenous peoples", s.indigenous], ["Arts and music", s.arts], ["Festival", s.festival]].map(([k, v]) => <div key={k}><p className="eyebrow">{k}</p><p className="mt-2 font-display text-lg leading-relaxed">{v}.</p></div>)}</div>
        </section>
        <section><H id="Nightlife" title="After dark" />
          {nightlife.length ? nightlife.map((c) => <p key={c.slug} className="mt-4 text-muted"><span className="text-ivory">{c.name}:</span> {[...(c.guide.nightlife ?? []), ...(c.guide.rooftops ?? [])].join(" · ")}</p>) : <p className="mt-4 text-muted">No curated nightlife guide yet. Use the live search below.</p>}
          <p className="mt-3 text-xs text-muted">The U.S. drinking age is 21, and many venues check ID.</p>
          <div className="mt-5">{s.cities[0] && <Nearby slug={s.cities[0].slug} kind="nightlife" label={`Bars and clubs near ${s.cities[0].name}`} />}</div>
        </section>
        <section><H id="Stay" title="Where to stay" />
          <p className="mt-4 text-muted">Example nightly planning prices (not live rates): hostel bed ≈ $45, budget ≈ $95, mid-range ≈ $170, unique stay ≈ $230, resort ≈ $320, luxury ≈ $430, scaled by city cost.</p>
          <div className="mt-5 grid gap-6 md:grid-cols-2">{s.cities.slice(0, 2).map((c) => <Nearby key={c.slug} slug={c.slug} kind="hotels" label={`Find real places to stay in ${c.name}`} />)}</div>
        </section>
        <section><H id="Practical" title="Before you go" />
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <ul className="space-y-3 text-sm text-muted">
              <li><b className="text-ivory">Getting around:</b> {s.cities[0]?.guide.transit ?? "A rental car is the practical choice outside city centres; compare age fees and one-way charges."}</li>
              <li><b className="text-ivory">Safety:</b> Check weather alerts (weather.gov) and road or park conditions; carry water and do not rely on phone coverage in remote areas. In emergencies dial 911.</li>
              <li><b className="text-ivory">Local tip:</b> Book timed-entry permits and popular tickets ahead, especially {s.best_season}.</li>
              <li><b className="text-ivory">Daily estimate:</b> about {usd(BUDGET_DAY.moderate)} per person at moderate level, excluding long-distance travel.</li>
            </ul>
            <div>{s.cities[0] && <Weather slug={s.cities[0].slug} />}</div>
          </div>
          {parks?.available && <ul className="mt-6 space-y-3">{parks.parks!.slice(0, 6).map((p) => <li key={p.url}><a className="text-sea" href={p.url} target="_blank" rel="noreferrer">{p.name}</a><p className="text-xs text-muted">{p.description}</p></li>)}</ul>}
          {parks && !parks.available && <p className="mt-4 text-xs text-muted">National Park Service feed: {parks.message}</p>}
        </section>
        <section><h2 className="text-4xl">Pairs well with</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-4">{s.related.map((r) => <li key={r.abbr}><button className="w-full text-left" onClick={() => router.push(`/states/${r.abbr}`)}><Photo wiki={wikiState(r)} alt={r.name} className="h-40" /><h3 className="mt-3 text-xl">{r.name}</h3><p className="text-xs text-muted">{r.tagline}</p></button></li>)}</ul>
        </section>
      </div>
    </article>
  );
}
