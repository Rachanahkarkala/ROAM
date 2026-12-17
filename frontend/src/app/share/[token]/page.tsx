"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Budget, DayPlan, Summary, TripMap } from "@/components/TripView";
import { useApi } from "@/lib/api";
import { useStore } from "@/lib/store";
import type { Itinerary } from "@/lib/types";

export default function Page() {
  const { token } = useParams<{ token: string }>();
  const { data, error } = useApi<{ name: string; document: Itinerary }>(`/shared/${token}`);
  const [day, setDay] = useState<number | null>(null);
  const setTrip = useStore((s) => s.setTrip);
  const router = useRouter();
  if (error) return <p className="wrap py-32">{(error as Error).message}</p>;
  if (!data) return <div className="h-[60vh] animate-pulse bg-deep" />;
  const trip = data.document;
  return (
    <div className="wrap py-10">
      <p className="eyebrow">Shared journey</p><h1 className="mb-5 text-4xl">{data.name}</h1>
      <button className="btn-gold mb-5" onClick={() => { setTrip(trip, null); router.push("/itinerary"); }}>Make my own copy</button>
      <Summary trip={trip} />
      <TripMap trip={trip} day={day} className="my-6 h-[28rem]" />
      <div className="mb-6 flex flex-wrap gap-2">{trip.days.map((d) => <button key={d.number} className="chip" aria-pressed={day === d.number} onClick={() => setDay(day === d.number ? null : d.number)}>Day {d.number}</button>)}</div>
      <div className="grid gap-8 lg:grid-cols-[1fr_18rem]"><div className="space-y-12">{trip.days.filter((d) => !day || d.number === day).map((d) => <DayPlan key={d.number} day={d} />)}</div><Budget trip={trip} /></div>
    </div>
  );
}
