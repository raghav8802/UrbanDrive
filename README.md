# Urban Drive Car Rental

Website and admin section for Urban Drive Car Rental, Rajendra Nagar, Sahibabad.

| Folder | What it holds |
| --- | --- |
| `apps/web` | The website and the admin section (Next.js) |
| `packages/core` | Rules shared by both: dates, prices, form checks |
| `packages/db` | Database tables, starting cars, bookings and holds |

## Put it live on Vercel

1. Upload this folder to a **private** GitHub repository.
2. On [vercel.com/new](https://vercel.com/new), import the repository. Set **Root Directory** to `apps/web`. Leave the other build settings as they are.
3. Under **Environment Variables**, add `ADMIN_PASSWORD`: a long password only you know, at least 8 characters. Press **Deploy**.
4. In the project, open **Storage**, create a **Neon Postgres** database and connect it to the project. This adds `DATABASE_URL` for you.
5. Open **Deployments** and redeploy the latest one. Tables and the starting cars are created on the first visit.
6. Open `your-site.vercel.app/admin`, sign in, and **check every car's price, deposit, km limit and mileage**. The starting figures are estimates.

To use your own domain, add it in the project's **Settings > Domains**.

Check Vercel's current plan terms: its free Hobby plan is for non-commercial use, so a business site needs a paid plan.

## Using the admin section

- **Overview**: new requests, today's pickups, cars due back.
- **Bookings**: confirm, decline, mark as returned, message the customer on WhatsApp.
- **Calendar and holds**: 30 days of every car, and a form to hold a car for any period.
- **Cars**: add or edit cars, upload outside and inside photos, choose the cover, hide a car.
- **Settings**: phone, WhatsApp, address, hours, rental terms.

A request keeps its dates until you confirm or decline it. The site does not send emails or messages by itself, so check the Overview page for new requests.

## Run it on your computer

Needs Node.js 22.18 or newer.

```bash
npm install
npm run setup
npm run dev
```

Open http://localhost:3000. `npm run setup` writes your local admin password to `apps/web/.env.local`. Local data is kept in `apps/web/.data`; delete that folder to start again.

`npm test` runs the booking tests. Set `TEST_DATABASE_URL` to an empty Postgres database to run them there too.
