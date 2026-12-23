import { z } from "zod";
import { isDate } from "./dates.ts";
import { BODY_TYPES, FUELS, HOLD_REASONS, TRANSMISSIONS } from "./types.ts";

/** Accepts 98765 43210, 098765-43210 or +91 98765 43210 and returns +919876543210. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^0+/, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

export const formatPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");

const phone = z.string().transform((v, ctx) => {
  const p = normalizePhone(v);
  if (!p) {
    ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number." });
    return z.NEVER;
  }
  return p;
});
const optionalPhone = z.string().trim().pipe(z.union([z.literal(""), phone]));
const date = z.string().refine(isDate, "Choose a valid date.");
const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const required = (label: string, max = 80) => text(max).min(1, `Enter the ${label}.`);
const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `Enter the ${label} as a whole number.`)
    .transform(Number)
    .refine((n) => n >= min && n <= max, `The ${label} must be between ${min} and ${max}.`);
const optionalWhole = (label: string, min: number, max: number) =>
  z.string().trim().transform((v) => v || null).pipe(z.union([z.null(), whole(label, min, max)]));
const kmpl = z.string().trim().regex(/^\d{1,2}(\.\d)?$/, "Enter km per litre, such as 12 or 12.5.").transform(Number);
const lines = z
  .string()
  .max(3000)
  .transform((v) => v.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 40));

export const bookingSchema = z.object({
  start: date,
  end: date,
  pickup_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pickup time."),
  customer_name: text(80).min(2, "Enter your full name."),
  phone,
  email: z.union([z.literal(""), z.email("Enter a valid email address, or leave it empty.")]),
  message: text(500),
  agree: z.literal("on", "Confirm that you hold a valid licence and accept the rental terms."),
});
export type BookingInput = z.output<typeof bookingSchema>;

export const carSchema = z
  .object({
    brand: required("brand", 40),
    model: required("model", 60),
    year: optionalWhole("year", 1990, 2100),
    body_type: z.enum(BODY_TYPES),
    color: required("colour", 40),
    registration: text(20).transform((v) => v.toUpperCase()),
    fuel: z.enum(FUELS),
    transmission: z.enum(TRANSMISSIONS),
    seats: whole("number of seats", 2, 20),
    boot_litres: optionalWhole("boot space", 0, 5000),
    tank_litres: optionalWhole("tank size", 1, 300),
    mileage_min: kmpl,
    mileage_max: kmpl,
    km_per_day: whole("daily km limit", 1, 5000),
    extra_km_rate: whole("extra km rate", 0, 1000),
    price_per_day: whole("price per day", 1, 1_000_000),
    deposit: whole("deposit", 0, 10_000_000),
    min_days: whole("minimum days", 1, 30),
    description: text(1200),
    interior_color: text(60),
    interior_summary: text(600),
    interior_features: lines,
    features: lines,
    status: z.enum(["live", "hidden"]),
  })
  .refine((c) => c.mileage_max >= c.mileage_min, { path: ["mileage_max"], message: "This must be at least the lower figure." });
export type CarInput = z.output<typeof carSchema>;

export const holdSchema = z
  .object({ car_id: z.uuid(), start: date, end: date, reason: z.enum(HOLD_REASONS), note: text(200) })
  .refine((h) => h.end >= h.start, { path: ["end"], message: "The last day must be on or after the first day." });
export type HoldInput = z.output<typeof holdSchema>;

export const settingsSchema = z.object({
  phone: optionalPhone,
  whatsapp: optionalPhone,
  email: z.union([z.literal(""), z.email("Enter a valid email address, or leave it empty.")]),
  address: required("address", 300),
  hours: required("opening hours", 80),
  terms: required("rental terms", 8000),
});

/** First message per field, for showing next to the input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return out;
}
