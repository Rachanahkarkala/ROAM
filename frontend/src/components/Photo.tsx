"use client";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { findPhoto } from "@/lib/photos";

/** Licensed photography with a designed fallback (generated contour art, unique per subject) and attribution. */
export default function Photo({ wiki, alt, className = "", credit = true, wide = false, subject }: { wiki: string | string[]; alt: string; className?: string; credit?: boolean; wide?: boolean; subject?: string }) {
  const titles = (Array.isArray(wiki) ? wiki : [wiki]).filter(Boolean);
  const width = wide ? 1920 : 960;
  const { data } = useQuery({ queryKey: ["photo", titles, width, !subject], queryFn: () => findPhoto(titles, width, !subject), staleTime: Infinity, gcTime: 3_600_000, retry: 1 });
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [data?.url]);
  const seed = [...titles[0]].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
  const show = data?.url && !failed;
  return (
    <figure className={`relative overflow-hidden bg-surface ${className}`}>
      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id={`g${seed}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={`hsl(${195 + (seed % 50)},42%,24%)`} /><stop offset="1" stopColor="#0b1220" /></linearGradient></defs>
        <rect width="400" height="300" fill={`url(#g${seed})`} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} fill="none" stroke="#D6B77A" strokeOpacity={0.09 + (i % 3) * 0.04}
            d={`M-20 ${90 + i * 26} C ${60 + (seed % 90)} ${20 + i * 30}, ${200 + ((seed * 3) % 80)} ${200 + i * 8}, 420 ${60 + i * 28 + (seed % 40)}`} />
        ))}
      </svg>
      {show && (
        // eslint-disable-next-line @next/next/no-img-element
        <motion.img initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9 }}
          src={data.url!} alt={alt} loading={wide ? "eager" : "lazy"} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {/* When the picture is of something else (a dish, the neighbourhood), say so. */}
      {show && subject !== undefined && data.from !== subject && (
        <span className="absolute left-2 top-2 z-10 max-w-[90%] truncate rounded-sm bg-black/65 px-2 py-0.5 text-[10px] text-ivory">Pictured: {data.from}</span>)}
      {!show && <span className="sr-only">{alt} (illustrated placeholder)</span>}
      {show && credit && (
        <figcaption className="absolute bottom-0 right-0 z-10 max-w-full truncate bg-black/60 px-2 py-0.5 text-[9px] text-ivory/80">
          <a href={data.source_page ?? "#"} target="_blank" rel="noreferrer">{data.author ?? "Wikimedia Commons"} · {data.license ?? "see source"}</a>
        </figcaption>
      )}
    </figure>
  );
}
