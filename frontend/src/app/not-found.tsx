import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-40"><h1 className="text-4xl">Uncharted territory.</h1><p className="my-4 text-muted">That page does not exist.</p><Link className="btn-gold" href="/explore">Back to the map</Link></div>;
}
