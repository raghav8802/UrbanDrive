"use client";

import type { Photo, PhotoKind } from "@urban/core";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { changePhotoKind, coverPhoto, removePhoto } from "@/lib/admin-actions";

const NAV = [["/admin", "Overview"], ["/admin/bookings", "Bookings"], ["/admin/calendar", "Calendar and holds"], ["/admin/cars", "Cars"], ["/admin/settings", "Settings"]] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin">
      {NAV.map(([href, label]) => (
        <Link key={href} href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}

export function ActionButton({ action, children, confirm: question, className = "btn small" }: { action: () => Promise<void>; children: ReactNode; confirm?: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending} onClick={() => { if (!question || window.confirm(question)) start(action); }}>
      {children}
    </button>
  );
}

/** Phone photos are 5 to 12 MB. Shrinking them here makes uploads quick and the site fast. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("empty"))), "image/jpeg", 0.82));
}

export function PhotoManager({ carId, photos }: { carId: string; photos: Photo[] }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [, start] = useTransition();

  async function upload(files: File[], kind: PhotoKind) {
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const small = await shrink(file).catch(() => { throw new Error("this file could not be read. Save it as JPG and try again."); });
        const body = new FormData();
        body.set("file", small, "photo.jpg");
        body.set("carId", carId);
        body.set("kind", kind);
        const res = await fetch("/admin/upload", { method: "POST", body });
        if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "the upload failed. Try again.");
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : "the upload failed."}`);
      }
    }
    setStatus("");
    setProblems(failed);
    router.refresh();
  }

  const picker = (kind: PhotoKind, label: string) => (
    <label className="btn">
      {label}
      <input type="file" accept="image/*" multiple disabled={Boolean(status)} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void upload(files, kind); }} />
    </label>
  );

  return (
    <div>
      <div className="upload">{picker("exterior", "Add outside photos")}{picker("interior", "Add inside photos")}</div>
      <div role="status">
        {status && <p className="notice wait">{status}</p>}
        {problems.map((p) => <p key={p} className="notice bad">{p}</p>)}
      </div>
      {photos.length === 0 && <p className="hint">No photos yet. The first one you add becomes the cover.</p>}
      <div className="photo-grid">
        {photos.map((p, i) => (
          <figure key={p.id}>
            <img src={p.url} alt={p.alt} loading="lazy" />
            <figcaption>
              <select aria-label="Photo shows" value={p.kind} onChange={(e) => { const kind = e.target.value as PhotoKind; start(() => changePhotoKind(p.id, kind)); }}>
                <option value="exterior">Outside</option><option value="interior">Inside</option>
              </select>
              <div className="photo-tools">
                {i === 0 ? <strong>Cover photo</strong> : <ActionButton className="link" action={() => coverPhoto(p.id)}>Make cover</ActionButton>}
                <ActionButton className="link" confirm="Delete this photo? This cannot be undone." action={() => removePhoto(p.id)}>Delete</ActionButton>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
