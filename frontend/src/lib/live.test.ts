import { describe, expect, it } from "vitest";
import { VENUES } from "./venues";
import { isPhoto, STATE_PHOTO } from "./photos";

describe("live data helpers", () => {
  it("lists places to eat, go out and stay for every city", () => {
    expect(Object.keys(VENUES)).toHaveLength(62);
    for (const city of Object.values(VENUES)) for (const list of [city.eat, city.night, city.stay]) expect(list.length).toBeGreaterThan(0);
  });
  it("rejects flags, seals and maps as photos", () => {
    expect(["Flag_of_X.svg", "Seal of X.png", "X_locator_map.png"].some(isPhoto)).toBe(false);
    expect(isPhoto("Niagara_Falls.jpg")).toBe(true);
    expect(Object.keys(STATE_PHOTO)).toHaveLength(51);
  });
});
