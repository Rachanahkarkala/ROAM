import { beforeEach, describe, expect, it } from "vitest";
import { useStore } from "./store";
import type { Itinerary } from "./types";

const t = (name: string) => ({ name }) as Itinerary;
beforeEach(() => useStore.setState({ trip: null, past: [], wanted: [], tripId: null }));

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
});
