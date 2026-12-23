import { carName } from "@urban/core";
import { addPhoto, getCar, getDb } from "@urban/db";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";

const MAX = 4 * 1024 * 1024; // Vercel accepts request bodies up to 4.5 MB

/** Trusts the file's own first bytes, not the type the browser claims. */
function imageType(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (Buffer.from(b.subarray(0, 4)).toString() === "RIFF" && Buffer.from(b.subarray(8, 12)).toString() === "WEBP") return "image/webp";
  return null;
}

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("Your session has ended. Sign in again.", 401);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) return fail("No photo was received.");
  if (file.size > MAX) return fail("This photo is larger than 4 MB.");
  const data = Buffer.from(await file.arrayBuffer());
  const mime = imageType(data);
  if (!mime) return fail("Use a JPG, PNG or WebP photo.");
  const db = await getDb();
  const car = await getCar(db, { id: String(form.get("carId")) });
  if (!car) return fail("This car no longer exists.", 404);
  const kind = form.get("kind") === "interior" ? "interior" : "exterior";
  const photo = await addPhoto(db, { carId: car.id, kind, alt: `${carName(car)}, ${kind}`, mime, data });
  revalidatePath("/", "layout");
  return Response.json({ id: photo.id });
}
