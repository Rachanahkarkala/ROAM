import { beforeEach, describe, expect, it } from "vitest";
import { useStore } from "./store";
import type { Itinerary } from "./types";

const t = (name: string) => ({ name }) as Itinerary;
beforeEach(() => useStore.setState({ trip: null, past: [], wanted: [], tripId: null, draft: {}, resets: 0 }));

describe("trip store", () => {
  it("supports undo", () => {
    useStore.getState().setTrip(t("a"));
    useStore.getState().setTrip(t("b"));
    useStore.getState().undo();
    expect(useStore.getState().trip?.name).toBe("a");
  });
  it("toggles trip ideas", () => {
    useStore.getState().toggleWanted("boston");
    useStore.getState().toggleWanted("boston");
    expect(useStore.getState().wanted).toEqual([]);
  });
  it("resetPlan wipes the trip, history, must-see cities and draft", () => {
    useStore.getState().setTrip(t("arizona-boston"), 7);
    useStore.getState().setTrip(t("arizona-boston-v2"));
    useStore.getState().toggleWanted("boston");
    useStore.getState().setDraft({ start: "phoenix" });
    useStore.getState().resetPlan();
    const s = useStore.getState();
    expect([s.trip, s.tripId, s.past, s.wanted, s.draft]).toEqual([null, null, [], [], {}]);
    expect(s.resets).toBe(1);
  });
  it("clearWanted drops must-see cities but keeps the trip", () => {
    useStore.getState().setTrip(t("a"));
    useStore.getState().toggleWanted("boston");
    useStore.getState().clearWanted();
    expect(useStore.getState().wanted).toEqual([]);
    expect(useStore.getState().trip?.name).toBe("a");
  });
});
