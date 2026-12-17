import { describe, expect, it } from "vitest";
import { toPlaces } from "./overpass";
import { isPhoto, STATE_PHOTO } from "./photos";

describe("live data helpers", () => {
  it("keeps named places and drops unsafe links", () => {
    const out = toPlaces([{ type: "way", id: 5, center: { lat: 1, lon: 2 }, tags: { name: "Inn", tourism: "hotel", website: "javascript:alert(1)" } }, { type: "node", id: 6, lat: 1, lon: 2, tags: {} }]);
    expect(out).toEqual([{ osm_id: "way/5", name: "Inn", kind: "hotel", lat: 1, lon: 2, cuisine: undefined, stars: undefined, website: null }]);
  });
  it("rejects flags, seals and maps as photos", () => {
    expect(["Flag_of_X.svg", "Seal of X.png", "X_locator_map.png"].some(isPhoto)).toBe(false);
    expect(isPhoto("Niagara_Falls.jpg")).toBe(true);
    expect(Object.keys(STATE_PHOTO)).toHaveLength(51);
  });
});
