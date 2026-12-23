import Link from "next/link";
export default function NotFound() {
  return <main className="wrap narrow center"><h1>We can’t find that page</h1><p>The car may have been taken off the list, or the link may be wrong.</p><p><Link className="btn primary" href="/cars">See all cars</Link></p></main>;
}
