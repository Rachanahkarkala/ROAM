"use client";
import { Maximize2, Minimize2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Budget, DayPlan, Summary, TripMap } from "@/components/TripView";
import { api, useApi } from "@/lib/api";
import { usd } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { City, Itinerary } from "@/lib/types";

export default function Page() {
  const router = useRouter();
  const { trip, tripId, past, setTrip, undo, resetPlan } = useStore();
  const me = useApi("/auth/me").data;
  const cities = useApi<City[]>("/cities").data ?? [];
  const [day, setDay] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  if (!trip) return <div className="wrap py-32"><h1 className="text-4xl">No journey yet.</h1><p className="my-4 text-muted">Plan one, or describe it to the concierge.</p><div className="flex gap-3"><Link className="btn-gold" href="/plan">Plan a trip</Link><Link className="btn-line" href="/concierge">Ask the concierge</Link></div></div>;

  const body = { params: trip.params, skeleton: trip.skeleton };
  const current = day && day <= trip.days.length ? day : null;
  async function run(fn: () => Promise<void>) {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  const edit = (op: Record<string, unknown>) => run(async () => setTrip(await api<Itinerary>("/itineraries/edit", { method: "POST", body: { ...body, op } })));
  const regenerate = (change: Record<string, unknown>) => run(async () => setTrip(await api<Itinerary>("/itineraries/generate", { method: "POST", body: { ...trip.params, ...change } })));
  const save = () => run(async () => {
    if (!me) { router.push("/account"); return; }
    const res = await api<{ id: number }>(tripId ? `/trips/${tripId}` : "/trips", { method: tripId ? "PUT" : "POST", body });
    setTrip(trip, res.id); setMsg("Saved to your account.");
  });
  const share = () => run(async () => {
    if (!me) { router.push("/account"); return; }
    let id = tripId;
    if (id) await api(`/trips/${id}`, { method: "PUT", body });
    else { id = (await api<{ id: number }>("/trips", { method: "POST", body })).id; setTrip(trip, id); }
    const { token } = await api<{ token: string }>(`/trips/${id}/share`, { method: "POST" });
    const url = `${location.origin}/share/${token}`;
    await navigator.clipboard?.writeText(url).catch(() => {});
    setMsg(`Read-only link: ${url}`);
  });
  const download = (name: string, blob: Blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href); };
  const pdf = () => run(async () => {
    const res = await fetch("/api/v1/itineraries/pdf", { method: "POST", headers: { "Content-Type": "application/json", "X-Roam-Client": "web" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error("PDF export failed");
    download("roam-itinerary.pdf", await res.blob());
  });
  const summaryJson = () => download("roam-trip.json", new Blob([JSON.stringify({ name: trip.name, overview: trip.overview, budget: trip.budget, days: trip.days.map((d) => ({ day: d.number, date: d.date, base: d.base.name, travel: d.travel && { mode: d.travel.mode, km: d.travel.km, hours: d.travel.hours }, activities: d.activities.map((a) => a.name), hotel: d.hotel.name })) }, null, 2)], { type: "application/json" }));

  return (
    <div className="mx-auto max-w-[1600px] px-3 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Your itinerary</p><h1 className="text-3xl sm:text-4xl">{trip.name}</h1></div>
        <div className="no-print flex flex-wrap gap-2">
          <button className="btn-gold" disabled={busy} onClick={save}>Save</button><button className="btn-line" onClick={share}>Share</button><button className="btn-line" onClick={pdf}>PDF</button>
          <button className="btn-line" onClick={() => window.print()}>Print</button><button className="btn-line" onClick={summaryJson}>Summary</button>
          <button className="btn-line" disabled={!past.length} onClick={undo}>Undo</button>
          <button className="btn-line" onClick={() => { if (confirm("Clear this plan and start a fresh trip? Anything you haven't saved will be lost.")) { resetPlan(); router.push("/plan"); } }}>Reset plan</button>
        </div>
      </header>
      {msg && <p role="status" className="mb-3 break-all text-sm text-gold">{msg}</p>}
      <Summary trip={trip} />
      <div className="no-print my-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <select aria-label="Trip length" className="field" value={trip.params.days} disabled={busy} onChange={(e) => regenerate({ days: +e.target.value })}>{Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1} days</option>)}</select>
        <select aria-label="Transportation" className="field" value={trip.params.transport} disabled={busy} onChange={(e) => regenerate({ transport: e.target.value })}>{["mixed", "car", "train", "bus", "flights", "public"].map((x) => <option key={x}>{x}</option>)}</select>
        <select aria-label="Budget level" className="field" value={trip.params.budget_tier} disabled={busy} onChange={(e) => regenerate({ budget_tier: e.target.value })}>{["budget", "moderate", "comfortable", "premium", "luxury"].map((x) => <option key={x}>{x}</option>)}</select>
        <input key={trip.params.budget_usd ?? "none"} aria-label="Total budget in USD, press Enter" className="field" type="number" min={1} placeholder="Budget $ + Enter" defaultValue={trip.params.budget_usd ?? ""} onKeyDown={(e) => e.key === "Enter" && regenerate({ budget_usd: Number(e.currentTarget.value) || null })} />
        <select aria-label="Add a destination city" className="field" value="" disabled={busy} onChange={(e) => e.target.value && regenerate({ must_include: [...new Set([...trip.days.map((d) => d.base.slug), e.target.value])], exclude_cities: trip.params.exclude_cities.filter((x) => x !== e.target.value) })}><option value="">Add destination…</option>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <button className="btn-line" disabled={busy} onClick={() => regenerate({ exclude_attractions: [] })}>Regenerate all</button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[15rem_minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="no-print min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto lg:max-h-[42vh] lg:flex-col" aria-label="Days">
            <li><button className="chip w-full whitespace-nowrap text-left" aria-pressed={current === null} onClick={() => setDay(null)}>Whole journey</button></li>
            {trip.days.map((d) => <li key={d.number}><button className="chip w-full whitespace-nowrap text-left" aria-pressed={current === d.number} onClick={() => setDay(d.number)}>Day {d.number} · {d.base.name}</button></li>)}
          </ul>
          <Budget trip={trip} />
        </aside>
        <div className={`min-w-0 ${busy ? "opacity-60" : ""}`} aria-busy={busy}>
          {current ? <DayPlan day={trip.days[current - 1]} edit={edit} busy={busy} /> : (
            <ol className="space-y-2">{trip.days.map((d) => <li key={d.number}><button onClick={() => setDay(d.number)} className="panel flex w-full justify-between gap-3 p-4 text-left hover:border-gold"><span><span className="eyebrow">Day {d.number} · {d.base.name}</span><span className="mt-1 block text-sm">{d.travel ? `${d.travel.mode} from ${d.travel.from}. ` : ""}{d.activities.map((a) => a.name).join(" · ") || "Open day"}</span></span><span className="text-sm text-muted">{usd(d.costs.total)}</span></button></li>)}</ol>
          )}
          <div className="hidden print:block">{trip.days.map((d) => <div key={d.number} className="mt-6"><DayPlan day={d} /></div>)}<Budget trip={trip} /></div>
        </div>
        <div className={full ? "no-print fixed inset-0 z-[55] bg-night" : "no-print h-[60vh] lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:self-start"}>
          <div className="relative h-full">
            <TripMap trip={trip} day={current} className="h-full" />
            <button aria-label={full ? "Exit full-screen exploration" : "Full-screen exploration"} className="glass absolute right-2 top-2 z-10 p-2" onClick={() => setFull(!full)}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
            {full && <div className="glass absolute bottom-8 right-2 z-10 flex max-w-[90%] gap-1 overflow-x-auto p-2">{[null, ...trip.days.map((d) => d.number)].map((n) => <button key={n ?? 0} className="chip whitespace-nowrap" aria-pressed={current === n} onClick={() => setDay(n)}>{n ? `Day ${n} · ${trip.days[n - 1].travel ? trip.days[n - 1].travel!.km + " km" : trip.days[n - 1].base.name}` : "All"}</button>)}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
