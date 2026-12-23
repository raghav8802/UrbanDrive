import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "urban_admin";
const DAYS = 14;
const MIN_LENGTH = 8;

const password = () => process.env.ADMIN_PASSWORD ?? "";
export const isAdminConfigured = () => password().length >= MIN_LENGTH;

/** The signature depends on the password, so changing it signs everyone out. */
const sign = (expires: string) => createHmac("sha256", `${process.env.SESSION_SECRET ?? ""}:${password()}`).update(expires).digest("hex");
const same = (a: string, b: string) => {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
};

export const checkPassword = (attempt: string) => isAdminConfigured() && same(attempt, password());

export async function startSession() {
  const expires = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), path: "/admin", maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin() {
  if (!isAdminConfigured()) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && signature && same(signature, sign(expires)) && Number(expires) > Date.now());
}

/** Called by every admin page and every admin action, not only by the layout. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
