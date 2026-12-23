import { formatPhone, todayInIndia } from "@urban/core";
import { blockedRanges, getDb, getSettings, isDatabaseConfigured, listCars } from "@urban/db";
import Link from "next/link";
import { CarCard } from "@/components/car-card";
import { DateSearch } from "@/components/date-search";
import { availabilityFor } from "@/lib/availability";
import { MAPS_EMBED, MAPS_LINK, SITE_NAME, whatsappLink } from "@/lib/site";

export default async function Home() {
  if (!isDatabaseConfigured()) return null;
  const db = await getDb();
  const [cars, blocked, s] = await Promise.all([listCars(db), blockedRanges(db), getSettings(db)]);
  const today = todayInIndia();
  const business = {
    "@context": "https://schema.org", "@type": "AutoRental", name: SITE_NAME, telephone: s.phone || undefined, address: s.address,
    geo: { "@type": "GeoCoordinates", latitude: 28.6889577, longitude: 77.3570061 }, hasMap: MAPS_LINK,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, "\\u003c") }} />
      <section className="hero wrap">
        <div className="hero-text">
          <h1>Self-drive cars, rented by the day</h1>
          <p>Pick up in Rajendra Nagar, Sahibabad. See every car inside and out, check its free dates, and know the full price before you book.</p>
        </div>
        <div className="hero-photo"><img src="/cars/jaguar-xjl-side.jpg" alt="White Jaguar XJL parked in a paved courtyard" fetchPriority="high" width={1280} height={575} /></div>
        <DateSearch today={today} className="hero-search" />
      </section>

      <section className="wrap section">
        <div className="section-head"><h2>Our cars</h2><Link href="/cars">See all and filter</Link></div>
        <div className="cards">
          {cars.slice(0, 6).map((c) => <CarCard key={c.id} car={c} availability={availabilityFor(blocked.get(c.id), today)} />)}
        </div>
      </section>

      <section className="band">
        <div className="wrap section">
          <h2>How booking works</h2>
          <ol className="steps">
            <li><h3>Choose a car and dates</h3><p>The calendar shows which days are free. Your total appears as soon as you pick them.</p></li>
            <li><h3>We confirm with you</h3><p>We keep the dates for you, then call or message to confirm. You pay nothing online.</p></li>
            <li><h3>Collect the keys</h3><p>Show your licence and ID, pay the rent and refundable deposit, and drive away.</p></li>
          </ol>
        </div>
      </section>

      <section className="wrap section split">
        <div>
          <h2>Bring these to pickup</h2>
          <ul className="ticks">
            <li>Your original driving licence</li>
            <li>A government photo ID</li>
            <li>Payment for the rent and refundable deposit</li>
          </ul>
          <p><Link href="/terms">Read the full rental terms</Link></p>
        </div>
        <div className="faq">
          <h2>Common questions</h2>
          <details><summary>How is a rental day counted?</summary><p>By calendar day. The pickup day and the return day both count, so 10 to 12 January is three days.</p></details>
          <details><summary>Is there a kilometre limit?</summary><p>Yes, each car has a daily limit, shown on its page along with the rate for extra kilometres. The limits add up across your rental days.</p></details>
          <details><summary>Is fuel included?</summary><p>No. Return the car with the same fuel level it had at pickup. Each page shows the mileage to expect.</p></details>
          <details><summary>How do I change or cancel?</summary><p>Call or message us with your booking number as early as you can.</p></details>
        </div>
      </section>

      <section className="wrap section visit" id="visit">
        <div>
          <h2>Find us</h2>
          <p>{s.address}</p>
          <p>{s.hours}</p>
          <div className="actions">
            {s.whatsapp && <a className="btn primary" href={whatsappLink(s.whatsapp, "Hello, I would like to rent a car.")}>WhatsApp us</a>}
            {s.phone && <a className="btn" href={`tel:${s.phone}`}>Call {formatPhone(s.phone)}</a>}
            <a className="btn" href={MAPS_LINK}>Directions and Google reviews</a>
          </div>
        </div>
        <iframe src={MAPS_EMBED} title="Map showing Urban Drive Car Rental" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </section>
    </>
  );
}
