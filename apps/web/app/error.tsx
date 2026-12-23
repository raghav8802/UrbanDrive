"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap narrow center"><h1>This page didn’t load</h1><p>Something went wrong on our side. Try again in a moment.</p><p><button className="btn primary" onClick={reset}>Try again</button></p></main>;
}
