"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const R = 2;
// NASA Blue Marble (public domain): a whole-Earth satellite composite, served by Wikimedia Commons.
const IMAGERY = process.env.NEXT_PUBLIC_GLOBE_IMAGE ?? "https://commons.wikimedia.org/wiki/Special:FilePath/Land_ocean_ice_2048.jpg?width=1920";
const toVec = (lon: number, lat: number, r = R) => {
  const phi = (lat * Math.PI) / 180, th = (lon * Math.PI) / 180;
  return [r * Math.cos(phi) * Math.sin(th), r * Math.sin(phi), r * Math.cos(phi) * Math.cos(th)];
};

function segments(lines: number[][][], r: number) {
  const pos: number[] = [];
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    if (Math.abs(l[i][0] - l[i - 1][0]) > 180) continue;
    pos.push(...toVec(l[i - 1][0], l[i - 1][1], r), ...toVec(l[i][0], l[i][1], r));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function Earth({ states, still, imagery }: { states: number[][][]; still: boolean; imagery: THREE.Texture | null }) {
  const group = useRef<THREE.Group>(null);
  const t = useRef(0);
  const outline = useMemo(() => segments(states, R * 1.004), [states]);
  const grid = useMemo(() => {
    const lines: number[][][] = [];
    for (let lat = -60; lat <= 60; lat += 20) lines.push(Array.from({ length: 121 }, (_, i) => [-180 + i * 3, lat]));
    for (let lon = -180; lon < 180; lon += 20) lines.push(Array.from({ length: 57 }, (_, i) => [lon, -84 + i * 3]));
    return segments(lines, R);
  }, []);
  // Turn the globe so the continental US faces the camera, arriving from over the Atlantic.
  const target = (97 * Math.PI) / 180;
  useFrame((_, dt) => {
    if (!group.current) return;
    t.current = Math.min(1, still ? 1 : t.current + dt / 5);
    const ease = 1 - Math.pow(1 - t.current, 3);
    group.current.rotation.y = target - (1 - ease) * 2.4 + (still ? 0 : Math.sin(performance.now() / 9000) * 0.07);
  });
  return (
    <group rotation={[0.66, 0, 0]}>
      <group ref={group}>
        {/* Three.js starts its texture a quarter turn from our longitude zero, hence the rotation. */}
        <mesh rotation={[0, -Math.PI / 2, 0]}><sphereGeometry args={[R * 0.995, 64, 64]} />
          <meshStandardMaterial key={imagery ? "photo" : "plain"} color={imagery ? "#ffffff" : "#10203a"} map={imagery} roughness={0.85} /></mesh>
        <lineSegments geometry={grid}><lineBasicMaterial color="#76B9D5" transparent opacity={0.13} /></lineSegments>
        <lineSegments geometry={outline}><lineBasicMaterial color="#D6B77A" transparent opacity={0.9} /></lineSegments>
      </group>
    </group>
  );
}

export default function Globe() {
  const [states, setStates] = useState<number[][][]>([]);
  const [still, setStill] = useState(false);
  const [imagery, setImagery] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true;
    new THREE.TextureLoader().load(IMAGERY, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (live) setImagery(t); });
    return () => { live = false; };
  }, []); // if it cannot load, the drawn globe stays
  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    fetch("/data/us-states.json").then((r) => r.json()).then((geo: GeoJSON.FeatureCollection) =>
      setStates(geo.features.flatMap((f) => {
        const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
        return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flat() as number[][][];
      })));
  }, []);
  return (
    <Canvas camera={{ position: [0, 0, 4.4], fov: 45 }} dpr={[1, 1.75]} aria-hidden>
      <ambientLight intensity={1.1} />
      <directionalLight position={[-4, 3, 4]} intensity={2.4} color="#bcd9ff" />
      <Earth states={states} still={still} imagery={imagery} />
    </Canvas>
  );
}
