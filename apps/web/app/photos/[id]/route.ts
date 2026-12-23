import { getDb, getPhotoData } from "@urban/db";

/** Uploaded photos never change under the same address, so browsers and Vercel can keep them. */
export async function GET(_req: Request, { params }: RouteContext<"/photos/[id]">) {
  const photo = await getPhotoData(await getDb(), (await params).id);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data), {
    headers: { "Content-Type": photo.mime, "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}
