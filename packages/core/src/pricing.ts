import { countDays } from "./dates.ts";

type Priced = { price_per_day: number; km_per_day: number };

export function quote(car: Priced, start: string, end: string) {
  const days = countDays(start, end);
  return { days, total: days * car.price_per_day, kmIncluded: days * car.km_per_day };
}

export const rupees = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const number = (n: number) => new Intl.NumberFormat("en-IN").format(n);
