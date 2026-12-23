"use client";

import type { Photo, PhotoKind } from "@urban/core";
import { useState } from "react";

export function Gallery({ photos, name }: { photos: Photo[]; name: string }) {
  const [kind, setKind] = useState<PhotoKind>(photos[0]?.kind ?? "exterior");
  const [index, setIndex] = useState(0);
  const has = (k: PhotoKind) => photos.some((p) => p.kind === k);
  const shown = photos.filter((p) => p.kind === kind);
  const photo = shown[index];
  const step = (n: number) => setIndex((index + n + shown.length) % shown.length);
  if (!photo) return <div className="stage empty">Photos of the {name} are coming soon.</div>;

  return (
    <div className="gallery" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
      <div className="stage">
        <img src={photo.url} alt={photo.alt || `${name}, ${kind}`} fetchPriority="high" />
        {shown.length > 1 && (
          <div className="stage-nav">
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
            <span>{index + 1} / {shown.length}</span>
            <button type="button" onClick={() => step(1)} aria-label="Next photo">›</button>
          </div>
        )}
      </div>
      <div className="gallery-bar">
        {has("exterior") && has("interior") && (
          <div className="segmented" role="group" aria-label="Which photos to show">
            {(["exterior", "interior"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setIndex(0); }}>{k === "exterior" ? "Outside" : "Inside"}</button>
            ))}
          </div>
        )}
        <div className="thumbs">
          {shown.length > 1 && shown.map((p, i) => (
            <button key={p.id} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === index} onClick={() => setIndex(i)}><img src={p.url} alt="" loading="lazy" /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
