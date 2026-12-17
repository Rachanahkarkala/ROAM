"use client";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <div className="wrap py-40"><h1 className="text-3xl">Something went off the map.</h1><p className="my-4 text-muted">{error.message}</p><button className="btn-gold" onClick={reset}>Try again</button></div>;
}
