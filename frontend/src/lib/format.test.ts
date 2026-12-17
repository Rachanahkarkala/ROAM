import { describe, expect, it } from "vitest";
import { fee, move, titleCase, usd } from "./format";
import { errorMessage } from "./api";

describe("format", () => {
  it("formats money and fees without inventing values", () => {
    expect(usd(3500.4)).toBe("$3,500");
    expect([fee(null), fee(0), fee(30)]).toEqual(["Fee: check", "Free entry", "≈ $30"]);
  });
  it("reorders immutably and ignores out-of-range moves", () => {
    const a = [1, 2, 3];
    expect(move(a, 1, -1)).toEqual([2, 1, 3]);
    expect(move(a, 0, -1)).toBe(a);
    expect(a).toEqual([1, 2, 3]);
  });
  it("title-cases slugs", () => expect(titleCase("national-parks")).toBe("National Parks"));
  it("turns API validation errors into readable text", () => {
    expect(errorMessage({ detail: [{ loc: ["body", "days"], msg: "too small" }] }, 422)).toBe("days: too small");
  });
});
