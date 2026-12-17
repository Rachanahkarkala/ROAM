"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Itinerary, Params } from "./types";

type Store = {
  trip: Itinerary | null; tripId: number | null; past: Itinerary[];
  wanted: string[];                       // cities the visitor added while browsing
  setTrip: (t: Itinerary, id?: number | null) => void;
  undo: () => void; clear: () => void;
  toggleWanted: (slug: string) => void;
  draft: Partial<Params>; setDraft: (d: Partial<Params>) => void;
};

export const useStore = create<Store>()(persist((set) => ({
  trip: null, tripId: null, past: [], wanted: [], draft: {},
  setTrip: (trip, id) => set((s) => ({ trip, tripId: id === undefined ? s.tripId : id, past: s.trip ? [...s.past.slice(-9), s.trip] : [] })),
  undo: () => set((s) => (s.past.length ? { trip: s.past[s.past.length - 1], past: s.past.slice(0, -1) } : s)),
  clear: () => set({ trip: null, tripId: null, past: [] }),
  toggleWanted: (slug) => set((s) => ({ wanted: s.wanted.includes(slug) ? s.wanted.filter((x) => x !== slug) : [...s.wanted, slug] })),
  setDraft: (d) => set((s) => ({ draft: { ...s.draft, ...d } })),
}), { name: "roam", version: 1 }));
