"use client";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SaveButton, { type SavedItem } from "@/components/SaveButton";
import { api, useApi } from "@/lib/api";
import { titleCase, usd } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Attraction, City, Itinerary, State } from "@/lib/types";

type User = { name: string; email: string };
type TripRow = { id: number; name: string; start_date: string | null; shared: boolean; overview: { days: number; total_usd: number; destinations: string[] } };
type Entry = { id: number; title: string; place: string; notes: string; rating: number; visited_on: string | null; has_photo: boolean };

function Auth() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  return (
    <div className="wrap max-w-md py-24">
      <h1 className="text-4xl">{mode === "login" ? "Welcome back." : "Start your atlas."}</h1>
      <form className="mt-8 space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setError("");
        try { await api(`/auth/${mode}`, { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) }); qc.invalidateQueries(); } catch (err) { setError((err as Error).message); }
      }}>
        {mode === "signup" && <label className="block text-xs text-muted">Name<input name="name" required maxLength={80} autoComplete="name" className="field mt-1" /></label>}
        <label className="block text-xs text-muted">Email<input name="email" type="email" required autoComplete="email" className="field mt-1" /></label>
        <label className="block text-xs text-muted">Password (8 characters or more)<input name="password" type="password" required minLength={8} maxLength={72} autoComplete={mode === "login" ? "current-password" : "new-password"} className="field mt-1" /></label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button className="btn-gold w-full">{mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      <button className="mt-4 text-sm text-gold" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "New here? Create an account" : "Have an account? Log in"}</button>
    </div>
  );
}

export default function Page() {
  const me = useApi<User | null>("/auth/me");
  if (me.isLoading) return <div className="h-[60vh] animate-pulse bg-deep" />;
  return me.data ? <Dashboard user={me.data} /> : <Auth />;
}

function Dashboard({ user }: { user: User }) {
  const qc = useQueryClient(), router = useRouter(), setTrip = useStore((s) => s.setTrip), resetPlan = useStore((s) => s.resetPlan);
  const trips = useApi<TripRow[]>("/trips").data ?? [];
  const saved = useApi<SavedItem[]>("/me/saved").data ?? [];
  const prefs = useApi<{ home_city: string; interests: string[]; budget_tier: string; style: string }>("/me/preferences").data;
  const journal = useApi<Entry[]>("/me/journal").data ?? [];
  const states = useApi<State[]>("/states").data ?? [];
  const cities = useApi<City[]>("/cities").data ?? [];
  const attractions = useApi<Attraction[]>("/attractions").data ?? [];
  const meta = useApi<{ interests: string[] }>("/meta").data;
  const [msg, setMsg] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const refresh = (k: string) => qc.invalidateQueries({ queryKey: [k] });
  const link = (s: SavedItem) => s.kind === "state" ? [states.find((x) => x.abbr === s.ref)?.name, `/states/${s.ref}`]
    : s.kind === "city" ? [cities.find((x) => x.slug === s.ref)?.name, `/cities/${s.ref}`]
    : s.kind === "attraction" ? [attractions.find((x) => String(x.id) === s.ref)?.name, `/cities/${attractions.find((x) => String(x.id) === s.ref)?.city}`]
    : [titleCase(s.ref), `/discover#${s.ref}`];
  const open = async (id: number) => { const t = await api<{ document: Itinerary }>(`/trips/${id}`); setTrip(t.document, id); router.push("/itinerary"); };

  const TripList = ({ title, rows }: { title: string; rows: TripRow[] }) => (
    <section><h2 className="text-2xl">{title}</h2>
      {!rows.length && <p className="mt-2 text-sm text-muted">Nothing here yet.</p>}
      <ul className="mt-3 space-y-2">{rows.map((t) => <li key={t.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div><p className="font-display text-lg">{t.name}</p><p className="text-xs text-muted">{t.start_date ?? "No date"} · {t.overview.destinations.join(" → ")} · {usd(t.overview.total_usd)}</p></div>
        <div className="flex gap-2"><button className="chip" onClick={() => open(t.id)}>Open</button>
          <button className="chip" onClick={async () => { await api(`/trips/${t.id}/duplicate`, { method: "POST" }); refresh("/trips"); }}>Duplicate</button>
          {t.shared && <button className="chip" onClick={async () => { await api(`/trips/${t.id}/share`, { method: "DELETE" }); refresh("/trips"); }}>Stop sharing</button>}
          <button className="chip" onClick={async () => { if (confirm(`Delete "${t.name}"?`)) { await api(`/trips/${t.id}`, { method: "DELETE" }); refresh("/trips"); } }}>Delete</button></div>
      </li>)}</ul>
    </section>
  );

  return (
    <div className="wrap space-y-14 py-12">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">{user.email}</p><h1 className="text-5xl">{user.name}</h1></div>
        <button className="btn-line" onClick={async () => { await api("/auth/logout", { method: "POST" }); resetPlan(); qc.clear(); location.assign("/account"); }}>Log out</button></header>
      <TripList title="Upcoming and planned trips" rows={trips.filter((t) => !t.start_date || t.start_date >= today)} />
      <TripList title="Travel history" rows={trips.filter((t) => t.start_date && t.start_date < today)} />
      <div className="grid gap-10 md:grid-cols-3">
        {([["Wishlist", "wishlist"], ["Favourites", "favourite"], ["Recently explored", "recent"]] as const).map(([title, list]) => (
          <section key={list}><h2 className="text-2xl">{title}</h2>
            <ul className="mt-3 space-y-2">{saved.filter((s) => s.list_name === list).map((s) => { const [name, href] = link(s); return <li key={s.kind + s.ref} className="flex items-center justify-between gap-2 border-b border-white/10 py-2 text-sm"><Link href={href!}>{name ?? s.ref}</Link>{list !== "recent" && <SaveButton kind={s.kind} refId={s.ref} list={list} label="Saved" />}</li>; })}</ul>
            {!saved.some((s) => s.list_name === list) && <p className="mt-2 text-sm text-muted">Nothing yet.</p>}
          </section>
        ))}
      </div>
      {prefs && <section className="panel p-6"><h2 className="text-2xl">Profile and travel preferences</h2>
        <form className="mt-4 space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          await api("/me/profile", { method: "PUT", body: { name: f.get("name") } });
          await api("/me/preferences", { method: "PUT", body: { home_city: f.get("home_city"), budget_tier: f.get("budget_tier"), style: f.get("style"), interests: f.getAll("interests") } });
          refresh("/auth/me"); refresh("/me/preferences"); setMsg("Preferences saved.");
        }}>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="text-xs text-muted">Name<input name="name" required defaultValue={user.name} className="field mt-1" /></label>
            <label className="text-xs text-muted">Home city<select key={cities.length} name="home_city" defaultValue={prefs.home_city} className="field mt-1"><option value="">None</option>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
            <label className="text-xs text-muted">Budget<select name="budget_tier" defaultValue={prefs.budget_tier} className="field mt-1">{["budget", "moderate", "comfortable", "premium", "luxury"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-xs text-muted">Style<select name="style" defaultValue={prefs.style} className="field mt-1">{["relaxed", "balanced", "packed"].map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
          <div className="flex flex-wrap gap-3">{meta?.interests.map((i) => <label key={i} className="text-sm"><input type="checkbox" name="interests" value={i} defaultChecked={prefs.interests.includes(i)} className="mr-1 accent-[#D6B77A]" />{i}</label>)}</div>
          <button className="btn-gold">Save preferences</button> <span role="status" className="text-sm text-moss">{msg}</span>
        </form>
      </section>}
      <section><h2 className="text-2xl">Travel journal</h2>
        <form className="panel mt-4 grid gap-3 p-5 sm:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget, f = new FormData(form);
          if (!f.get("visited_on")) f.delete("visited_on");
          try { await api("/me/journal", { method: "POST", body: f }); form.reset(); refresh("/me/journal"); setMsg(""); } catch (err) { setMsg((err as Error).message); }
        }}>
          <input name="title" required aria-label="Title" placeholder="Title" className="field" /><input name="place" required aria-label="Place visited" placeholder="Place visited" className="field" />
          <input name="visited_on" type="date" aria-label="Date visited" className="field" /><select name="rating" aria-label="Your rating" className="field" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select>
          <textarea name="notes" aria-label="Notes" placeholder="Notes" rows={3} className="field sm:col-span-2" />
          <label className="text-xs text-muted">Photo (JPEG, PNG or WebP, under 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block" /></label>
          <button className="btn-gold">Add entry</button>
        </form>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">{journal.map((j) => <li key={j.id} className="panel p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {j.has_photo && <img src={`/api/v1/me/journal/${j.id}/photo`} alt={j.title} className="mb-3 h-52 w-full object-cover" />}
          <p className="eyebrow">{j.place} · {j.visited_on}</p><h3 className="text-xl">{j.title} <span className="text-gold">{"★".repeat(j.rating)}</span></h3><p className="text-sm text-muted">{j.notes}</p>
          <button className="mt-2 text-xs text-muted underline" onClick={async () => { await api(`/me/journal/${j.id}`, { method: "DELETE" }); refresh("/me/journal"); }}>Delete</button></li>)}</ul>
      </section>
    </div>
  );
}
