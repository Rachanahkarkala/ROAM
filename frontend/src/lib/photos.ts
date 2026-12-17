// Photos are looked up by the visitor's browser: Wikipedia and Wikimedia Commons allow this from any site.
export type Img = { url: string | null; author?: string | null; license?: string | null; source_page?: string | null; from?: string | null };

/** A landmark photo for each state. A state's own article usually leads with a flag or a map. */
export const STATE_PHOTO: Record<string, string> = {
  AL: "Little River Canyon National Preserve", AK: "Denali", AZ: "Grand Canyon", AR: "Buffalo National River", CA: "Yosemite National Park",
  CO: "Maroon Bells", CT: "Mystic Seaport Museum", DE: "Cape Henlopen State Park", DC: "National Mall", FL: "Everglades National Park",
  GA: "Savannah, Georgia", HI: "Nā Pali Coast State Park", ID: "Sawtooth Range (Idaho)", IL: "Chicago", IN: "Indiana Dunes National Park",
  IA: "Effigy Mounds National Monument", KS: "Flint Hills", KY: "Mammoth Cave National Park", LA: "French Quarter", ME: "Acadia National Park",
  MD: "Assateague Island", MA: "Boston", MI: "Pictured Rocks National Lakeshore", MN: "Boundary Waters Canoe Area Wilderness",
  MS: "Natchez Trace Parkway", MO: "Gateway Arch", MT: "Glacier National Park (U.S.)", NE: "Chimney Rock National Historic Site",
  NV: "Valley of Fire State Park", NH: "White Mountains (New Hampshire)", NJ: "Cape May, New Jersey", NM: "White Sands National Park",
  NY: "Niagara Falls", NC: "Blue Ridge Parkway", ND: "Theodore Roosevelt National Park", OH: "Cuyahoga Valley National Park",
  OK: "Wichita Mountains", OR: "Crater Lake", PA: "Independence Hall", RI: "The Breakers", SC: "Charleston, South Carolina",
  SD: "Badlands National Park", TN: "Great Smoky Mountains", TX: "Big Bend National Park", UT: "Delicate Arch", VT: "Stowe, Vermont",
  VA: "Shenandoah National Park", WA: "Mount Rainier", WV: "New River Gorge Bridge", WI: "Apostle Islands", WY: "Grand Teton National Park",
};

const WIKI = "https://en.wikipedia.org/w/api.php";
const COMMONS = "https://commons.wikimedia.org/w/api.php";

async function query(base: string, params: Record<string, string>) {
  const url = `${base}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", ...params })}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Photo lookup failed (HTTP ${res.status})`);
  return (await res.json()).query;
}

/** True for a photograph; false for flags, seals, maps and other drawings. */
export const isPhoto = (file: string) => /\.(jpe?g|png)$/i.test(file) && !/(flag|seal|logo|map|locator|coat.of.arms)/i.test(file);
const plain = (html?: string) => html?.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim().slice(0, 80) || null;

type Info = { thumburl?: string; url?: string; descriptionurl?: string; extmetadata?: Record<string, { value: string }> };
const credit = (url: string, info?: Info): Img => ({
  url, author: plain(info?.extmetadata?.Artist?.value), license: plain(info?.extmetadata?.LicenseShortName?.value), source_page: info?.descriptionurl ?? null,
});

async function fromArticle(title: string, width: number): Promise<Img | null> {
  const q = await query(WIKI, { titles: title, redirects: "1", prop: "pageimages", piprop: "thumbnail|name", pithumbsize: String(width), pilicense: "free" });
  const page = q?.pages?.[0];
  if (!page?.thumbnail?.source || !isPhoto(page.pageimage ?? "")) return null;
  const meta = await query(WIKI, { titles: `File:${page.pageimage}`, prop: "imageinfo", iiprop: "extmetadata|url" }).catch(() => null);
  return credit(page.thumbnail.source, meta?.pages?.[0]?.imageinfo?.[0]);
}

async function fromSearch(words: string, width: number): Promise<Img | null> {
  const q = await query(COMMONS, { generator: "search", gsrsearch: `${words} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "10", prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: String(width) });
  type Page = { title: string; index: number; imageinfo?: (Info & { width: number; height: number })[] };
  const hit = ((q?.pages ?? []) as Page[]).sort((a, b) => a.index - b.index)
    .find((p) => isPhoto(p.title) && (p.imageinfo?.[0]?.width ?? 0) >= 1000 && p.imageinfo![0].width > p.imageinfo![0].height);
  const info = hit?.imageinfo?.[0];
  return info?.thumburl ? credit(info.thumburl, info) : null;
}

/** First article that has a photograph, then a Commons search. `width` must be a Wikimedia standard size. */
export async function findPhoto(titles: string[], width = 1280, search = true): Promise<Img> {
  for (const t of titles) {
    const hit = await fromArticle(t, width);
    if (hit) return { ...hit, from: t };
  }
  return (search && (await fromSearch(titles[0], width))) || { url: null };
}
