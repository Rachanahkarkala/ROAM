"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, useApi } from "@/lib/api";
import { titleCase, usd } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { City, Itinerary, Params } from "@/lib/types";

const INITIAL: Params = { days: 7, start: "new-york", start_date: null, adults: 2, children: 0, regions: [], budget_tier: "moderate", budget_usd: null, style: "balanced", interests: [], transport: "mixed", accommodation: null, priority: "balanced", must_include: [], exclude_cities: [], exclude_attractions: [] };
const LENGTHS: [number, string][] = [[3, "Long weekend"], [7, "One week"], [10, "Ten days"], [14, "Two weeks"]];
const STYLES: [string, string][] = [["relaxed", "Relaxed"], ["balanced", "Balanced"], ["packed", "Packed"]];
const TIERS = ["budget", "moderate", "comfortable", "premium", "luxury"].map((t) => [t, titleCase(t)] as [string, string]);
const TRANSPORT: [string, string][] = [["mixed", "Mixed"], ["car", "Rental car"], ["train", "Train"], ["bus", "Bus"], ["flights", "Flights"], ["public", "Public transport"]];
const STAYS: [string, string][] = [["", "Match my budget"], ["hostel", "Hostel"], ["budget", "Budget"], ["midrange", "Mid-range"], ["unique", "Unique stay"], ["resort", "Resort"], ["luxury", "Luxury"]];

// These components live outside the page on purpose. Defined inside it, React would rebuild them on every
// keystroke, which throws away the cursor position and jumps the form back to its start.
function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="panel space-y-5 rounded-md p-5 sm:p-7">
      <div><h2 className="text-2xl">{title}</h2>{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}</div>
      {children}
    </section>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText((t) => (Number(t) === value && t !== "" ? t : String(value))); }, [value]);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = (n: number) => { setText(String(n)); onChange(n); };
  const type = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 2);
    setText(digits);                                   // the box may be empty while you retype
    const n = Number(digits);
    if (digits && n >= min && n <= max) onChange(n);
  };
  const button = "w-11 shrink-0 text-lg text-muted transition hover:text-gold disabled:opacity-25";
  return (
    <div>
      <label htmlFor={`n-${label}`} className="text-xs text-muted">{label}</label>
      <div className="mt-1 flex overflow-hidden rounded-sm border border-white/15 bg-night/80 focus-within:border-gold">
        <button type="button" className={button} aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => commit(clamp(value - 1))}>−</button>
        <input id={`n-${label}`} className="w-full min-w-0 bg-transparent py-2.5 text-center text-base text-ivory" inputMode="numeric" value={text}
          onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => commit(clamp(text === "" ? value : Number(text)))} />
        <button type="button" className={button} aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => commit(clamp(value + 1))}>+</button>
      </div>
    </div>
  );
}

function Segments({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => <button type="button" key={v} className="chip !rounded-sm !px-4 !py-2" aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}
      </div>
    </fieldset>
  );
}

function Chips({ label, items, on, toggle }: { label: string; items: string[]; on: string[]; toggle: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((i) => <button type="button" key={i} className="chip" aria-pressed={on.includes(i)} onClick={() => toggle(i)}>{titleCase(i)}</button>)}
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const meta = useApi<{ regions: string[]; interests: string[] }>("/meta");
  const cities = useApi<City[]>("/cities").data ?? [];
  const me = useApi("/auth/me").data;
  const prefs = useApi<{ home_city: string; interests: string[]; budget_tier: string; style: string }>(me ? "/me/preferences" : null).data;
  const { setTrip, wanted, toggleWanted, clearWanted, resetPlan, resets, draft, setDraft } = useStore();
  const [p, setP] = useState<Params>(INITIAL);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const set = <K extends keyof Params>(k: K, v: Params[K]) => { setP((x) => ({ ...x, [k]: v })); setDraft({ [k]: v }); };
  useEffect(() => { setP((x) => ({ ...x, ...draft, exclude_cities: [], exclude_attractions: [] })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (prefs) setP((x) => ({ ...x, start: draft.start ?? (prefs.home_city || x.start), interests: draft.interests ?? prefs.interests, budget_tier: prefs.budget_tier, style: prefs.style })); }, [prefs]); // eslint-disable-line react-hooks/exhaustive-deps

  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const cityName = (slug: string) => cities.find((c) => c.slug === slug)?.name ?? titleCase(slug);
  const label = (options: [string, string][], v: string) => options.find((o) => o[0] === v)?.[1] ?? v;
  const travellers = `${p.adults} ${p.adults === 1 ? "adult" : "adults"}${p.children ? `, ${p.children} ${p.children === 1 ? "child" : "children"}` : ""}`;
  const summary: [string, string][] = [
    ["Travellers", travellers],
    ["From", cityName(p.start)],
    ["Starting", p.start_date ? new Date(p.start_date + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Dates open"],
    ["Regions", p.regions.length ? p.regions.map(titleCase).join(", ") : "Anywhere"],
    ["Must see", wanted.length ? wanted.map(cityName).join(", ") : "Up to us"],
    ["Interests", p.interests.length ? p.interests.map(titleCase).join(", ") : "A bit of everything"],
    ["Pace", label(STYLES, p.style)],
    ["Budget", p.budget_usd ? `${usd(p.budget_usd)} total` : label(TIERS, p.budget_tier)],
    ["Travel by", label(TRANSPORT, p.transport)],
  ];

  // Whenever the plan is reset (the button here, or the automatic guest reset on a fresh visit), put the form back to defaults.
  const seenResets = useRef(resets);
  useEffect(() => {
    if (seenResets.current === resets) return;
    seenResets.current = resets;
    setP({ ...INITIAL, ...(prefs ? { start: prefs.home_city || INITIAL.start, interests: prefs.interests, budget_tier: prefs.budget_tier, style: prefs.style } : {}) });
    setError("");
  }, [resets]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const body = { ...p, must_include: [...new Set([...p.must_include.filter((x) => wanted.includes(x)), ...wanted])] };
      setTrip(await api<Itinerary>("/itineraries/generate", { method: "POST", body }), null);
      clearWanted();                                   // these cities now live in the trip; the next plan starts fresh
      router.push("/itinerary");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="wrap py-12">
      <h1 className="text-4xl sm:text-5xl">Plan your trip</h1>
      <p className="mb-8 mt-2 text-muted">Only the trip length and starting city matter. Change anything else you care about.</p>
      {meta.error && <p role="alert" className="mb-4 text-sm text-red-300">{meta.error.message}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Section title="When and who">
            <Segments label="Quick lengths" value={String(p.days)} options={LENGTHS.map(([n, l]) => [String(n), l])} onChange={(v) => set("days", Number(v))} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Stepper label="Days" value={p.days} min={1} max={30} onChange={(n) => set("days", n)} />
              <Stepper label="Adults" value={p.adults} min={1} max={12} onChange={(n) => set("adults", n)} />
              <Stepper label="Children" value={p.children} min={0} max={8} onChange={(n) => set("children", n)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-muted">Starting city<select className="field mt-1" value={p.start} onChange={(e) => set("start", e.target.value)}>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
              <label className="text-xs text-muted">Start date (optional)<input className="field mt-1" type="date" value={p.start_date ?? ""} onChange={(e) => set("start_date", e.target.value || null)} /></label>
            </div>
          </Section>
          <Section title="Where to go" hint="Pick regions, name cities, or leave it open.">
            <Chips label="Preferred regions" items={meta.data?.regions ?? []} on={p.regions} toggle={(v) => set("regions", flip(p.regions, v))} />
            <label className="block text-xs text-muted">Must-see cities<select className="field mt-1" value="" onChange={(e) => e.target.value && !wanted.includes(e.target.value) && toggleWanted(e.target.value)}><option value="">Add a city…</option>{cities.filter((c) => !wanted.includes(c.slug)).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
            {wanted.length > 0 && <div className="flex flex-wrap gap-2">{wanted.map((w) => <button type="button" key={w} className="chip" aria-pressed aria-label={`Remove ${cityName(w)} from must-see cities`} onClick={() => toggleWanted(w)}>{cityName(w)} ✕</button>)}</div>}
          </Section>
          <Section title="What you love">
            <Chips label="Interests" items={meta.data?.interests ?? []} on={p.interests} toggle={(v) => set("interests", flip(p.interests, v))} />
            <Segments label="Pace" value={p.style} options={STYLES} onChange={(v) => set("style", v)} />
          </Section>
          <Section title="Budget and comfort">
            <Segments label="Budget level" value={p.budget_tier} options={TIERS} onChange={(v) => set("budget_tier", v)} />
            <label className="block text-xs text-muted">Total budget in USD (optional)<input className="field mt-1" inputMode="numeric" placeholder="For example 3500" value={p.budget_usd ?? ""} onChange={(e) => set("budget_usd", Number(e.target.value.replace(/\D/g, "").slice(0, 7)) || null)} /></label>
            <Segments label="Getting between places" value={p.transport} options={TRANSPORT} onChange={(v) => set("transport", v)} />
            <Segments label="Where you sleep" value={p.accommodation ?? ""} options={STAYS} onChange={(v) => set("accommodation", v || null)} />
          </Section>
        </div>
        <aside aria-label="Your trip" className="glass rounded-md p-5 lg:sticky lg:top-24">
          <p className="font-display text-5xl text-gold">{p.days} <span className="text-2xl text-ivory">{p.days === 1 ? "day" : "days"}</span></p>
          <dl className="my-5 divide-y divide-white/10 text-sm">
            {summary.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
          {error && <p role="alert" className="mb-3 text-sm text-red-300">{error}</p>}
          <button className="btn-gold w-full py-4" disabled={busy}>{busy ? "Charting your route…" : "Generate itinerary"}</button>
          <button type="button" className="btn-line mt-3 w-full" disabled={busy} onClick={resetPlan}>Reset plan</button>
        </aside>
      </div>
    </form>
  );
}
