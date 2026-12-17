export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const fee = (n: number | null) => (n === null ? "Fee: check" : n === 0 ? "Free entry" : `≈ ${usd(n)}`);
export const titleCase = (s: string) => s.replace(/(^|[-_ ])\w/g, (m) => m.toUpperCase().replace(/[-_]/, " "));
/** Move an item by one position; returns a new array (used by the itinerary editor). */
export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const out = [...list];
  [out[index], out[to]] = [out[to], out[index]];
  return out;
}
export const BUDGET_DAY = { budget: 130, moderate: 220, comfortable: 320, premium: 500, luxury: 850 } as const;
