import { formatPhone } from "@urban/core";
import { getDb, getSettings, isDatabaseConfigured } from "@urban/db";
import Link from "next/link";
import type { ReactNode } from "react";
import { SetupNeeded } from "@/components/setup-needed";
import { MAPS_LINK, SITE_NAME, whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  if (!isDatabaseConfigured()) return <SetupNeeded />;
  const s = await getSettings(await getDb());
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="plate" aria-label={`${SITE_NAME}, home`}>URBAN DRIVE</Link>
          <nav aria-label="Main">
            <Link href="/cars">Cars</Link>
            <Link href="/track">My booking</Link>
            <Link href="/#visit" className="wide-only">Find us</Link>
          </nav>
          {s.phone && <a className="btn small" href={`tel:${s.phone}`}>Call<span className="wide-only">{formatPhone(s.phone)}</span></a>}
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div>
            <p className="plate">URBAN DRIVE</p>
            <p lang="hi">अर्बन ड्राइव कार रेंटल</p>
          </div>
          <div><p>{s.address}</p><p>{s.hours}</p></div>
          <ul>
            {s.phone && <li><a href={`tel:${s.phone}`}>{formatPhone(s.phone)}</a></li>}
            {s.whatsapp && <li><a href={whatsappLink(s.whatsapp, "Hello, I would like to rent a car.")}>WhatsApp us</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
            <li><a href={MAPS_LINK}>Open in Google Maps</a></li>
            <li><Link href="/terms">Rental terms</Link></li>
          </ul>
        </div>
      </footer>
    </>
  );
}
