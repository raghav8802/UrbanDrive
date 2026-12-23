export type PhotoKind = "exterior" | "interior";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type CarStatus = "live" | "hidden";

export type Photo = { id: string; car_id: string; kind: PhotoKind; alt: string; url: string; sort: number };

export type Car = {
  id: string;
  slug: string;
  brand: string;
  model: string;
  year: number | null;
  body_type: string;
  color: string;
  registration: string;
  fuel: string;
  transmission: string;
  seats: number;
  boot_litres: number | null;
  tank_litres: number | null;
  mileage_min: number;
  mileage_max: number;
  km_per_day: number;
  extra_km_rate: number;
  price_per_day: number;
  deposit: number;
  min_days: number;
  description: string;
  interior_color: string;
  interior_summary: string;
  interior_features: string[];
  features: string[];
  status: CarStatus;
  needs_review: boolean;
  photos: Photo[];
};

/** Both ends are inclusive calendar days, YYYY-MM-DD. */
export type DateRange = { start: string; end: string };

export type Hold = DateRange & { id: string; car_id: string; reason: string; note: string };

export type Booking = {
  id: string;
  ref: string;
  token: string;
  car_id: string;
  car_name: string;
  start: string;
  end: string;
  pickup_time: string;
  days: number;
  price_per_day: number;
  total: number;
  deposit: number;
  km_included: number;
  extra_km_rate: number;
  customer_name: string;
  phone: string;
  email: string;
  message: string;
  status: BookingStatus;
  admin_note: string;
  created_at: string;
};

export type Settings = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  terms: string;
};

export const FUELS = ["Petrol", "Diesel", "CNG", "Hybrid", "Electric"] as const;
export const TRANSMISSIONS = ["Automatic", "Manual"] as const;
export const BODY_TYPES = ["Hatchback", "Sedan", "SUV", "MUV", "Luxury sedan", "Luxury SUV", "Pickup"] as const;
export const HOLD_REASONS = ["Service or repair", "Phone booking", "Owner use", "Other"] as const;

export const carName = (c: { brand: string; model: string }) => `${c.brand} ${c.model}`;
