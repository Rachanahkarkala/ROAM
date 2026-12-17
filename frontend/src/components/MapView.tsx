"use client";
import maplibregl, { Map as MLMap, Marker, GeoJSONSource } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

const env = {
  vector: process.env.NEXT_PUBLIC_VECTOR_TILES ?? "https://tiles.openfreemap.org/planet",
  terrain: process.env.NEXT_PUBLIC_TERRAIN_TILES ?? "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
  satellite: process.env.NEXT_PUBLIC_SATELLITE_TILES ?? "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}",
};
export const US_VIEW = { center: [-97.5, 38.8] as [number, number], zoom: 3.4, pitch: 0, bearing: 0 };

export type Point = { id: string; lon: number; lat: number; name: string; kind: "city" | "park" | "attraction" | "hotel" | "restaurant" };
export type Route = { day: number; coordinates: [number, number][]; mode: string };
export type MapOptions = { terrain: boolean; satellite: boolean; streets: boolean; buildings: boolean; cities: boolean; parks: boolean; attractions: boolean; routes: boolean };
export const DEFAULTS: MapOptions = { terrain: false, satellite: true, streets: true, buildings: true, cities: true, parks: true, attractions: true, routes: true };

type Props = {
  points?: Point[]; routes?: Route[]; stops?: Point[]; activeDay?: number | null; options?: MapOptions; selectedState?: string | null;
  focus?: { lon: number; lat: number; zoom?: number; pitch?: number } | null; bounds?: [number, number][] | null;
  onState?: (abbr: string | null) => void; onHover?: (abbr: string | null) => void; onPoint?: (p: Point) => void;
  onReady?: (map: MLMap) => void; className?: string; animateRoute?: number; labels?: boolean;
};

type StateLabel = { name: string; abbr: string; at: [number, number]; west: number; east: number; area: number };

/** Centre of each state's largest polygon, biggest states first so they win label collisions. */
function toLabels(geo: GeoJSON.FeatureCollection): StateLabel[] {
  return geo.features.map((f) => {
    const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
    const rings = (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((p) => p[0]);
    const measured = rings.map((ring) => {
      let area = 0, x = 0, y = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        const cross = ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
        area += cross; x += (ring[i][0] + ring[i + 1][0]) * cross; y += (ring[i][1] + ring[i + 1][1]) * cross;
      }
      const xs = ring.map((c) => c[0]);
      return { area: Math.abs(area / 2), at: [x / (3 * area), y / (3 * area)] as [number, number], west: Math.min(...xs), east: Math.max(...xs) };
    });
    const main = measured.reduce((a, b) => (b.area > a.area ? b : a));
    return { name: String(f.properties?.name), abbr: String(f.properties?.abbr), ...main };
  }).sort((a, b) => b.area - a.area);
}

const COLORS = ["match", ["get", "kind"], "city", "#F5F2EA", "park", "#83B89A", "hotel", "#76B9D5", "restaurant", "#e39a7b", "#D6B77A"];
const fc = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function style(): maplibregl.StyleSpecification {
  const road = (id: string, classes: string[], color: string, width: number, minzoom: number): maplibregl.LayerSpecification => ({
    id, type: "line", source: "osm", "source-layer": "transportation", minzoom, filter: ["match", ["get", "class"], classes, true, false], paint: { "line-color": color, "line-width": width },
  });
  return {
    version: 8,
    sources: {
      osm: { type: "vector", url: env.vector },
      sat: { type: "raster", tiles: [env.satellite], tileSize: 256, maxzoom: 16, attribution: "Imagery: USGS The National Map" },
      dem: { type: "raster-dem", tiles: [env.terrain], tileSize: 256, encoding: "terrarium", maxzoom: 13, attribution: "Terrain: Mapzen / AWS Open Data" },
      states: { type: "geojson", data: "/data/us-states.json" },
      points: { type: "geojson", data: fc([]) },
      routes: { type: "geojson", data: fc([]) },
      progress: { type: "geojson", data: fc([]) },
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#080D18" } },
      { id: "state-fill", type: "fill", source: "states", paint: { "fill-color": ["case", ["boolean", ["feature-state", "selected"], false], "#2b4160", ["boolean", ["feature-state", "hover"], false], "#233652", "#141f33"], "fill-opacity": ["interpolate", ["linear"], ["zoom"], 4, 1, 8, 0.25] } },
      { id: "sat", type: "raster", source: "sat", layout: { visibility: "none" } },
      { id: "hills", type: "hillshade", source: "dem", layout: { visibility: "none" }, paint: { "hillshade-shadow-color": "#02050b", "hillshade-highlight-color": "#5b7190", "hillshade-exaggeration": 0.5 } },
      { id: "water", type: "fill", source: "osm", "source-layer": "water", paint: { "fill-color": "#0c1a2e" } },
      road("roads-major", ["motorway", "trunk", "primary"], "#4a5874", 1.3, 5),
      road("roads-minor", ["secondary", "tertiary", "minor"], "#2c3952", 0.8, 11),
      { id: "buildings", type: "fill-extrusion", source: "osm", "source-layer": "building", minzoom: 13, paint: { "fill-extrusion-color": "#34466a", "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.85 } },
      { id: "state-line", type: "line", source: "states", paint: { "line-color": ["case", ["any", ["boolean", ["feature-state", "selected"], false], ["boolean", ["feature-state", "hover"], false]], "#D6B77A", "#3d5578"], "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 2.4, 0.9] } },
      { id: "route-case", type: "line", source: "routes", layout: { "line-cap": "round" }, paint: { "line-color": "#080D18", "line-width": 6 } },
      { id: "route", type: "line", source: "routes", layout: { "line-cap": "round" }, paint: { "line-color": ["case", ["get", "active"], "#D6B77A", "#76B9D5"], "line-width": ["case", ["get", "active"], 4, 2.2], "line-dasharray": [2, 1.4] } },
      { id: "progress", type: "line", source: "progress", layout: { "line-cap": "round" }, paint: { "line-color": "#F5F2EA", "line-width": 3.5 } },
      { id: "points", type: "circle", source: "points", paint: { "circle-color": COLORS as maplibregl.ExpressionSpecification, "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3, 8, 6, 13, 9], "circle-stroke-color": "#080D18", "circle-stroke-width": 1.5 } },
    ],
  };
}

export default function MapView(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const cb = useRef(props);
  cb.current = props;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [tileWarning, setTileWarning] = useState(false);
  const markers = useRef<Marker[]>([]);
  const labelMarkers = useRef<Marker[]>([]);

  useEffect(() => {
    if (!box.current) return;
    let m: MLMap;
    try {
      m = new maplibregl.Map({ container: box.current, style: style(), ...US_VIEW, maxPitch: 75, attributionControl: { compact: true } });
    } catch {
      setFailed("This browser could not start WebGL, which the map needs.");
      return;
    }
    map.current = m;
    let hover: number | string | undefined;
    const setHover = (id?: number | string) => {
      if (hover !== undefined) m.setFeatureState({ source: "states", id: hover }, { hover: false });
      hover = id;
      if (id !== undefined) m.setFeatureState({ source: "states", id }, { hover: true });
    };
    m.on("error", (e) => { if ((e as unknown as { sourceId?: string }).sourceId && (e as unknown as { sourceId: string }).sourceId !== "states") setTileWarning(true); });
    m.on("mousemove", "state-fill", (e) => {
      const f = e.features?.[0];
      if (!f || f.id === hover || m.getZoom() > 7) return;
      setHover(f.id);
      cb.current.onHover?.(f.properties.abbr);
      m.getCanvas().style.cursor = "pointer";
    });
    m.on("mouseleave", "state-fill", () => { setHover(); cb.current.onHover?.(null); m.getCanvas().style.cursor = ""; });
    m.on("click", (e) => {
      const hit = m.queryRenderedFeatures(e.point, { layers: ["points"] })[0];
      if (hit) return cb.current.onPoint?.(JSON.parse(hit.properties.json));
      if (m.getZoom() > 7.5) return;
      const s = m.queryRenderedFeatures(e.point, { layers: ["state-fill"] })[0];
      if (s) cb.current.onState?.(s.properties.abbr);
    });
    m.on("mouseenter", "points", () => (m.getCanvas().style.cursor = "pointer"));
    let done = false;
    const init = () => {
      if (done || !m.getSource("points")) return;
      done = true;
      setReady(true);
      cb.current.onReady?.(m);
    };
    // `load` waits for remote tiles; the local layers are usable as soon as the style is parsed.
    m.on("styledata", init);
    m.on("load", init);
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; setReady(false); };
  }, []);

  const o = props.options ?? DEFAULTS;
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const vis = (id: string, v: boolean) => m.setLayoutProperty(id, "visibility", v ? "visible" : "none");
    vis("sat", o.satellite);
    // Over imagery the state borders need to be much brighter to read.
    m.setPaintProperty("state-line", "line-color", ["case", ["any", ["boolean", ["feature-state", "selected"], false], ["boolean", ["feature-state", "hover"], false]], "#D6B77A", o.satellite ? "#e8edf5" : "#3d5578"]);
    ["water", "roads-major", "roads-minor"].forEach((id) => vis(id, o.streets && !o.satellite));
    vis("buildings", o.buildings);
    vis("hills", o.terrain && !o.satellite);
    m.setTerrain(o.terrain ? { source: "dem", exaggeration: 1.35 } : null);
    ["route", "route-case", "progress"].forEach((id) => vis(id, o.routes));
  }, [ready, o.satellite, o.streets, o.buildings, o.terrain, o.routes]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const shown = (props.points ?? []).filter((p) => (p.kind === "city" ? o.cities : p.kind === "park" ? o.parks : p.kind === "attraction" ? o.attractions : true));
    (m.getSource("points") as GeoJSONSource).setData(fc(shown.map((p) => ({ type: "Feature", properties: { kind: p.kind, json: JSON.stringify(p) }, geometry: { type: "Point", coordinates: [p.lon, p.lat] } }))));
  }, [ready, props.points, o.cities, o.parks, o.attractions]);

  // State label positions come from the bundled boundaries, so names show even if the API or tiles are down.
  const [stateLabels, setStateLabels] = useState<StateLabel[]>([]);
  useEffect(() => {
    fetch("/data/us-states.json").then((r) => r.json()).then((geo: GeoJSON.FeatureCollection) => setStateLabels(toLabels(geo))).catch(() => {});
  }, []);

  // HTML labels avoid depending on a remote glyph server.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || props.labels === false) return;
    const cities = o.cities ? (props.points ?? []).filter((p) => p.kind === "city") : [];
    const make = () => {
      labelMarkers.current.forEach((x) => x.remove());
      labelMarkers.current = [];
      const z = m.getZoom();
      const taken: { x: number; y: number; w: number }[] = [];
      const place = (text: string, lngLat: [number, number], kind: "state" | "city") => {
        const at = m.project(lngLat);
        const y = kind === "city" ? at.y + 15 : at.y;
        const w = text.length * (kind === "state" ? 8.5 : 7);
        if (taken.some((t) => Math.abs(t.x - at.x) < (t.w + w) / 2 + 4 && Math.abs(t.y - y) < 17)) return;
        taken.push({ x: at.x, y, w });
        const el = document.createElement("div");
        el.className = kind === "state" ? "map-label map-label-state" : "map-label";
        el.textContent = text;
        labelMarkers.current.push(new maplibregl.Marker({ element: el, anchor: kind === "city" ? "top" : "center", offset: [0, kind === "city" ? 8 : 0] }).setLngLat(lngLat).addTo(m));
      };
      if (z <= 8) {
        for (const s of stateLabels) {
          const width = Math.abs(m.project([s.east, s.at[1]]).x - m.project([s.west, s.at[1]]).x);
          place(width > s.name.length * 8.5 ? s.name : s.abbr, s.at, "state"); // abbreviate where the state is too narrow
        }
      }
      if (z >= 3) cities.forEach((c) => place(c.name, [c.lon, c.lat], "city"));
    };
    make();
    m.on("moveend", make);
    return () => { m.off("moveend", make); labelMarkers.current.forEach((x) => x.remove()); };
  }, [ready, props.points, props.labels, o.cities, stateLabels]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    markers.current.forEach((x) => x.remove());
    markers.current = (props.stops ?? []).map((s, i) => {
      const el = document.createElement("button");
      el.className = "map-stop";
      el.textContent = String(i + 1);
      el.setAttribute("aria-label", `Stop ${i + 1}: ${s.name}`);
      el.onclick = (e) => { e.stopPropagation(); cb.current.onPoint?.(s); };
      return new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(m);
    });
  }, [ready, props.stops]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource("routes") as GeoJSONSource).setData(fc((props.routes ?? []).map((r) => ({ type: "Feature", properties: { active: r.day === props.activeDay }, geometry: { type: "LineString", coordinates: r.coordinates } }))));
  }, [ready, props.routes, props.activeDay]);

  // Route progression animation across all legs.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !props.animateRoute) return;
    const all = (props.routes ?? []).flatMap((r) => r.coordinates.slice(0, -1).flatMap((a, i) => {
      const b = r.coordinates[i + 1];
      return Array.from({ length: 12 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / 12, a[1] + ((b[1] - a[1]) * k) / 12]);
    }).concat([r.coordinates.at(-1)!]));
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const n = reduced() ? all.length : Math.max(2, Math.floor(((t - t0) / 6000) * all.length));
      (m.getSource("progress") as GeoJSONSource)?.setData(fc([{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: all.slice(0, n) } }]));
      if (n < all.length) raf = requestAnimationFrame(step);
    };
    (m.getSource("progress") as GeoJSONSource).setData(fc([]));
    if (all.length > 1) raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready, props.animateRoute, props.routes]);

  const selected = useRef<number | string | undefined>(undefined);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    let cancelled = false;
    fetch("/data/us-states.json").then((r) => r.json()).then((geo: GeoJSON.FeatureCollection) => {
      if (cancelled || !map.current) return;
      if (selected.current !== undefined) m.removeFeatureState({ source: "states", id: selected.current }, "selected");
      const f = geo.features.find((x) => x.properties?.abbr === props.selectedState);
      selected.current = f?.id;
      if (!f) return;
      m.setFeatureState({ source: "states", id: f.id! }, { selected: true });
      const flat = (f.geometry as GeoJSON.MultiPolygon).coordinates.flat(3) as unknown as number[];
      const b = new maplibregl.LngLatBounds();
      for (let i = 0; i < flat.length; i += 2) if (!(props.selectedState === "AK" && flat[i] > 0)) b.extend([flat[i], flat[i + 1]]);
      m.fitBounds(b, { padding: 60, duration: reduced() ? 0 : 1600, maxZoom: 7 });
    });
    return () => { cancelled = true; };
  }, [ready, props.selectedState]);

  useEffect(() => {
    const m = map.current;
    if (m && ready && props.focus) m.flyTo({ center: [props.focus.lon, props.focus.lat], zoom: props.focus.zoom ?? 10, pitch: props.focus.pitch ?? m.getPitch(), duration: reduced() ? 0 : 2200, essential: true });
  }, [ready, props.focus]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !props.bounds?.length) return;
    const b = new maplibregl.LngLatBounds();
    props.bounds.forEach((c) => b.extend(c));
    m.fitBounds(b, { padding: 60, maxZoom: 11, duration: reduced() ? 0 : 1400 });
  }, [ready, props.bounds]);

  return (
    <div className={`relative ${props.className ?? ""}`} data-ready={ready}>
      <div ref={box} className="absolute inset-0" role="application" aria-label="Interactive map. Use arrow keys to pan and plus or minus to zoom." />
      {failed && <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-muted">{failed}</p>}
      {tileWarning && <p role="status" className="absolute bottom-2 left-2 rounded-sm bg-black/70 px-2 py-1 text-[10px] text-muted">Some map tiles could not be loaded. Boundaries, markers and routes still work.</p>}
    </div>
  );
}
