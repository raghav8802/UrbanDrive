import type { CarInput, PhotoKind, Settings } from "@urban/core";
import type { Query } from "./client.ts";
import { insertCar } from "./cars.ts";

type SeedCar = { car: CarInput; photos: [file: string, kind: PhotoKind, alt: string][] };

/**
 * The company's own cars, from its Google Maps photos. Colours and equipment are what the photos show.
 * Prices, deposits, km limits, fuel and mileage are ESTIMATES: each car is marked "needs review" until
 * it is saved once in the admin section, and the site labels its price as indicative until then.
 */
const CARS: SeedCar[] = [
  {
    car: {
      brand: "Jaguar", model: "XJL", year: null, body_type: "Luxury sedan", color: "White", registration: "MH43AW0090",
      fuel: "Diesel", transmission: "Automatic", seats: 5, boot_litres: 520, tank_litres: 82,
      mileage_min: 9, mileage_max: 13, km_per_day: 200, extra_km_rate: 40, price_per_day: 15000, deposit: 50000, min_days: 1,
      description: "The long-wheelbase Jaguar XJ, with rear legroom to spare under a panoramic glass roof. Well suited to weddings, airport arrivals and days that call for a proper entrance.",
      interior_color: "Tan and cream leather",
      interior_summary: "Two-tone leather seats, a wood-rimmed steering wheel and a wood band that runs across the dashboard. Quilted floor mats throughout.",
      interior_features: ["Tan and cream leather seats", "Wood and leather steering wheel", "Central touchscreen", "Rotary gear selector", "Analogue clock", "Steering wheel audio controls", "Push-button start", "Quilted floor mats"],
      features: ["Panoramic glass roof", "Long wheelbase", "Alloy wheels", "Chrome mesh grille"],
      status: "live",
    },
    photos: [
      ["jaguar-xjl-side.jpg", "exterior", "White Jaguar XJL parked side-on in a paved courtyard"],
      ["jaguar-xjl-front.jpg", "exterior", "White Jaguar XJL with its doors open"],
      ["jaguar-xjl-dashboard.jpg", "interior", "Jaguar XJL dashboard with wood-rimmed steering wheel and cream leather seats"],
      ["jaguar-xjl-rear.jpg", "exterior", "Rear of the white Jaguar XJL"],
      ["jaguar-xjl-evening.jpg", "exterior", "Front of the Jaguar XJL in evening light"],
    ],
  },
  {
    car: {
      brand: "Toyota", model: "Fortuner", year: null, body_type: "SUV", color: "White with black roof", registration: "SK01PD7272",
      fuel: "Diesel", transmission: "Automatic", seats: 7, boot_litres: 296, tank_litres: 80,
      mileage_min: 9, mileage_max: 13, km_per_day: 250, extra_km_rate: 20, price_per_day: 7000, deposit: 20000, min_days: 1,
      description: "A seven-seat Fortuner on chunky all-terrain tyres. High ground clearance and room for luggage make it the one to take to the hills.",
      interior_color: "",
      interior_summary: "Three rows of seats for seven people. Fold the last row for more luggage space.",
      interior_features: ["Seven seats in three rows"],
      features: ["All-terrain tyres", "Side steps", "Roof rails", "Rear parking sensors", "Window visors"],
      status: "live",
    },
    photos: [
      ["fortuner-white-side.jpg", "exterior", "White Toyota Fortuner with black roof, front three-quarter view"],
      ["fortuner-white-front.jpg", "exterior", "Front of the white Toyota Fortuner"],
      ["fortuner-white-rear.jpg", "exterior", "Rear of the white Toyota Fortuner"],
    ],
  },
  {
    car: {
      brand: "Toyota", model: "SUV (add model name)", year: null, body_type: "SUV", color: "Black", registration: "",
      fuel: "Diesel", transmission: "Automatic", seats: 7, boot_litres: null, tank_litres: null,
      mileage_min: 9, mileage_max: 13, km_per_day: 250, extra_km_rate: 20, price_per_day: 7000, deposit: 20000, min_days: 1,
      description: "", interior_color: "", interior_summary: "", interior_features: [], features: ["All-terrain tyres", "Roof rails", "LED headlamps"],
      status: "hidden",
    },
    photos: [["toyota-black-front.jpg", "exterior", "Front of a black Toyota SUV"]],
  },
];

const SETTINGS: Settings = {
  phone: "+919971747316",
  whatsapp: "+919971747316",
  email: "",
  address: "Office No 4, Moon Star Apartment, 49, Sector 2, Rajendra Nagar, Sahibabad, Ghaziabad, Uttar Pradesh 201005",
  hours: "Open 24 hours",
  terms: `Booking
Your booking is a request until we confirm it by phone or WhatsApp. The dates are kept for you while we check.

Rental days
Rent is charged per calendar day. The pickup day and the return day both count.

Documents
Bring your original driving licence and a government photo ID at pickup. The person who books must be the person who drives.

Payment and deposit
Rent and the refundable deposit are paid at pickup. The deposit is returned after the car is checked at return.

Kilometres and fuel
Each car has a daily km limit. Kilometres above the limit are charged at the extra km rate shown on the car's page. Return the car with the same fuel level it had at pickup.

Tolls, fines and damage
Tolls, parking and traffic fines during the rental are paid by the customer. Tell us straight away about any accident, damage or breakdown.

Changes and cancellation
Call or message us as early as you can to change or cancel a booking.

Your details
We use your name, phone number and email only to manage your booking.`,
};

export async function seed(q: Query) {
  await q("INSERT INTO settings (id, data) VALUES (1, $1::jsonb)", [JSON.stringify(SETTINGS)]);
  for (const { car, photos } of CARS) {
    const id = await insertCar(q, car, true);
    for (const [i, [file, kind, alt]] of photos.entries())
      await q("INSERT INTO photos (car_id, kind, alt, sort, path) VALUES ($1,$2,$3,$4,$5)", [id, kind, alt, i, `/cars/${file}`]);
  }
}
