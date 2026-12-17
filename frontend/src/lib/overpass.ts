// Map listings fetched straight from the browser. Public Overpass servers often refuse server programs.
import type { OsmPlace } from "@/components/LivePanels";

const SERVERS = ["https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter"];
const FILTERS = {
  hotels: '["tourism"~"^(hotel|hostel|motel|guest_house)$"]',
  restaurants: '["amenity"~"^(restaurant|cafe)$"]',
  nightlife: '["amenity"~"^(bar|pub|nightclub)$"]',
};
export type Kind = keyof typeof FILTERS;
type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

export function toPlaces(elements: Element[]): OsmPlace[] {
  return elements.flatMap((e) => {
    const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (!t.name || lat === undefined || lon === undefined) return [];
    const site = t.website ?? t["contact:website"];
    return [{ osm_id: `${e.type}/${e.id}`, name: t.name, kind: t.tourism ?? t.amenity, lat, lon, cuisine: t.cuisine, stars: t.stars, website: site && /^https?:\/\//.test(site) ? site : null }];
  });
}

export async function searchPlaces(lat: number, lon: number, kind: Kind): Promise<OsmPlace[]> {
  const q = `[out:json][timeout:15];nwr${FILTERS[kind]}["name"](around:3000,${lat},${lon});out center 40;`;
  const failures: string[] = [];
  for (const url of SERVERS) {
    const host = new URL(url).host;
    try {
      const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(18000) });
      if (!res.ok) { failures.push(`${host}: HTTP ${res.status}`); continue; }
      const data = await res.json();
      if (!data.elements?.length && data.remark) { failures.push(`${host}: busy`); continue; }
      return toPlaces(data.elements ?? []);
    } catch (e) {
      failures.push(`${host}: ${(e as Error).name === "TimeoutError" ? "timed out" : "blocked or unreachable"}`);
    }
  }
  throw new Error(failures.join("; "));
}
