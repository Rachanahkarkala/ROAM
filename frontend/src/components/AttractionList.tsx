"use client";
import { motion } from "framer-motion";
import Photo from "./Photo";
import SaveButton from "./SaveButton";
import { fee } from "@/lib/format";
import type { Attraction } from "@/lib/types";

export default function AttractionList({ items, onLocate }: { items: Attraction[]; onLocate?: (a: Attraction) => void }) {
  if (!items.length) return <p className="text-muted">Nothing curated here yet.</p>;
  return (
    <div className="space-y-12">
      {items.map((a, i) => (
        <motion.article key={a.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="grid items-center gap-6 md:grid-cols-2">
          <Photo wiki={a.wiki} alt={a.name} className={`h-72 ${i % 2 ? "md:order-2" : ""}`} />
          <div>
            <p className="eyebrow">{a.categories.join(" · ")}</p><h3 className="mt-2 text-3xl">{a.name}</h3>
            <p className="mt-3 text-muted">{a.description}.</p>
            <p className="mt-2 text-xs text-muted">Allow about {a.hours_needed} h · {fee(a.fee_usd)} · confirm hours on the official site</p>
            <div className="mt-4 flex gap-2">{onLocate && <button className="chip" onClick={() => onLocate(a)}>Show on map</button>}<SaveButton kind="attraction" refId={a.id} /></div>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
