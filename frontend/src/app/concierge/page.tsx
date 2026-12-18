"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TripMap } from "@/components/TripView";
import { api } from "@/lib/api";
import { usd } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Itinerary, Params } from "@/lib/types";

type Msg = { from: "you" | "roam"; text: string };
const IDEAS = ["14 days: New York, Washington DC, Boston and Niagara Falls. History, food, architecture and nightlife. $3,500 budget.", "A 7 day road trip from Los Angeles for national parks", "Remove Boston and add Chicago", "Reduce hotel expenses and spend more on experiences"];

export default function Page() {
  const { trip, setTrip, resetPlan } = useStore();
  const [log, setLog] = useState<Msg[]>([{ from: "roam", text: "I'm the ROAM Concierge. Tell me how long you have, where you're drawn to and what you love. I'll build the route and you can reshape it as we talk." }]);
  const [params, setParams] = useState<Partial<Params> | null>(null);
  const [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log]); // braces matter: newer browsers return a Promise here

  function startOver() {
    resetPlan(); setParams(null); setText("");
    setLog([{ from: "roam", text: "Fresh start. Where would you like to go?" }]);
  }

  async function send(message: string) {
    if (!message.trim() || busy) return;
    setBusy(true); setText("");
    setLog((l) => [...l, { from: "you", text: message }]);
    try {
      // An existing itinerary is the context for edits: keep its cities unless told otherwise.
      const base = params ?? (trip ? { ...trip.params, must_include: [...new Set(trip.days.map((d) => d.base.slug))] } : null);
      const res = await api<{ reply: string; params: Partial<Params>; itinerary: Itinerary | null }>("/concierge", { method: "POST", body: { message, params: base, has_trip: !!trip } });
      setParams(res.itinerary ? { ...res.params, must_include: [...new Set(res.itinerary.days.map((d) => d.base.slug))] } : res.params);
      if (res.itinerary) setTrip(res.itinerary);
      setLog((l) => [...l, { from: "roam", text: res.reply }]);
    } catch (e) { setLog((l) => [...l, { from: "roam", text: (e as Error).message }]); }
    setBusy(false);
  }

  return (
    <div className="wrap grid gap-6 py-8 lg:grid-cols-2">
      <section className="panel flex h-[75vh] flex-col" aria-label="Conversation">
        <header className="flex items-center justify-between border-b border-white/10 p-4"><h1 className="text-2xl">ROAM Concierge</h1><button type="button" className="chip" disabled={busy} onClick={startOver}>Reset plan</button></header>
        <div className="flex-1 space-y-4 overflow-auto p-4" role="log" aria-live="polite">
          {log.map((m, i) => <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.from === "you" ? "ml-auto max-w-[85%] bg-gold/15 p-3 text-sm" : "max-w-[90%] border-l-2 border-gold pl-3 font-display leading-relaxed"}>{m.text}</motion.p>)}
          {busy && <p className="text-sm text-muted">Planning…</p>}
          <div ref={end} />
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-2">{IDEAS.map((s) => <button key={s} className="chip shrink-0 max-w-64 truncate" onClick={() => send(s)}>{s}</button>)}</div>
        <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input aria-label="Message the concierge" className="field" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Where would you like to go?" />
          <button className="btn-gold" disabled={busy}>Send</button>
        </form>
      </section>
      <section aria-label="Current plan">
        {mounted && trip ? (<>
          <TripMap trip={trip} day={null} className="h-80" />
          <h2 className="mt-4 text-2xl">{trip.name}</h2><p className="text-sm text-muted">Estimated {usd(trip.overview.total_usd)} · {trip.overview.distance_km.toLocaleString()} km</p>
          <ol className="mt-3 max-h-52 overflow-auto text-sm">{trip.days.map((d) => <li key={d.number} className="border-b border-white/10 py-1.5"><span className="text-gold">Day {d.number}</span> {d.base.name}: {d.activities.map((a) => a.name).join(", ") || "open day"}</li>)}</ol>
          <Link href="/itinerary" className="btn-line mt-4">Open full itinerary</Link>
        </>) : <div className="panel grid h-80 place-items-center text-sm text-muted">Your route will appear here.</div>}
      </section>
    </div>
  );
}
