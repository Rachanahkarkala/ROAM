"use client";
import { motion, useInView } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";
import Photo from "./Photo";
import { useApi } from "@/lib/api";
import type { Attraction } from "@/lib/types";

const Globe = dynamic(() => import("./Globe"), { ssr: false });
const Explorer = dynamic(() => import("./Explorer"), { ssr: false });

/** The map (and its data) is only fetched once the visitor scrolls near it. */
function LazyExplorer() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "300px" });
  return <div ref={ref} className="h-[78dvh] min-h-[520px] border-y border-white/10 bg-deep">{seen && <Explorer className="h-full" />}</div>;
}

export default function Home() {
  const collections = useApi<{ slug: string; title: string; intro: string; items: Attraction[] }[]>("/collections");
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center overflow-hidden">
        <div className="absolute inset-0 -z-10 md:left-[22%]"><Globe /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/80 to-transparent" />
        <p className="absolute bottom-2 right-3 text-[10px] text-muted">Globe imagery: NASA Blue Marble</p>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.2 }} className="wrap w-full py-20">
          <p className="eyebrow">39.8283° N · 98.5795° W</p>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.02] sm:text-7xl">The world is vast. Your next adventure is waiting.</h1>
          <p className="mt-6 max-w-md text-lg text-muted">Discover America, one destination at a time.</p>
          <div className="mt-9 flex flex-wrap gap-3"><Link href="/explore" className="btn-gold">Explore the map</Link><Link href="/plan" className="btn-line">Plan your journey</Link></div>
        </motion.div>
      </section>
      <section aria-labelledby="explorer-h">
        <div className="wrap py-14"><p className="eyebrow">The explorer</p><h2 id="explorer-h" className="mt-2 text-4xl">Fifty states, one living map.</h2></div>
        <LazyExplorer />
      </section>
      <section className="wrap py-24">
        <p className="eyebrow">Discover America</p><h2 className="mt-2 text-4xl">Start with a feeling.</h2>
        {collections.isError && <p className="mt-6 text-muted">Collections are unavailable while the API is offline.</p>}
        <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-12">
          {(collections.data ?? Array.from({ length: 4 })).slice(0, 4).map((c, i) => (
            <motion.article key={c?.slug ?? i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={i % 3 === 0 ? "md:col-span-7" : "md:col-span-5"}>
              {c ? <Link href={`/discover#${c.slug}`} className="group block"><Photo wiki={c.items[0].wiki} alt={c.items[0].name} className="h-80" />
                <h3 className="mt-4 text-2xl group-hover:text-gold">{c.title}</h3><p className="text-sm text-muted">{c.intro}</p></Link> : <div className="h-80 animate-pulse bg-surface" />}
            </motion.article>
          ))}
        </div>
      </section>
    </>
  );
}
