"use client";
import dynamic from "next/dynamic";
const Explorer = dynamic(() => import("@/components/Explorer"), { ssr: false, loading: () => <div className="h-[calc(100dvh-4rem)] animate-pulse bg-deep" /> });
export default function Page() {
  return <><h1 className="sr-only">Explore the United States</h1><Explorer className="h-[calc(100dvh-4rem)]" /></>;
}
