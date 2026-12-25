import type { Metadata } from "next";
import NavBar from "@/components/NavBar";
import DealCard from "@/components/DealCard";
import SeoBlock from "@/components/seo/SeoBlock";
import { getRideDeals } from "@/lib/dealsData";

// New deals arrive with each weekly deployment; re-render hourly so ended codes disappear.
export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return getRideDeals().deals.length > 0 ? {} : { robots: { index: false, follow: true } };
}

const GROUPS = [
  { tag: "#ridehailing", title: "Ride-hailing promo codes", id: "ride-hailing" },
  { tag: "#carsharing", title: "Car sharing offers", id: "car-sharing" },
];

export default function Page() {
  const { deals, updatedAt } = getRideDeals();
  return (
    <>
      <div className="cpc-app">
        <NavBar />
        <div className="deals-page">
          <header className="deals-hero">
            <div className="cpc-hero-eyebrow">Updated weekly · Grab, TADA, Gojek, GetGo, Tribecar &amp; more</div>
            <h1 className="cpc-hero-title" style={{ fontSize: 32 }}>Ride &amp; Car Sharing Deals in Singapore</h1>
            <p className="cpc-hero-sub" style={{ maxWidth: 540, margin: "8px auto 0" }}>
              Current promo codes for ride-hailing apps and car sharing, with the minimum spend,
              card and end date checked every week.
            </p>
          </header>
          <div className="deals-content">
            <div className="deals-meta-row">
              <span className="t-caption-sm">{deals.length} deal{deals.length !== 1 ? "s" : ""}</span>
              <span className="t-caption-sm">
                Updated {new Date(updatedAt).toLocaleDateString("en-SG", { dateStyle: "medium", timeZone: "Asia/Singapore" })}
              </span>
            </div>
            {deals.length === 0 && (
              <div className="deals-state">
                <div style={{ fontSize: 40 }}>🚕</div>
                <p>No ride deals right now. New ones are added every week.</p>
              </div>
            )}
            {GROUPS.map(g => {
              const list = deals.filter(d => d.tags.includes(g.tag));
              return list.length > 0 && (
                <section key={g.id} id={g.id} className="ride-group" aria-labelledby={`${g.id}-h`}>
                  <h2 id={`${g.id}-h`} className="home-section-heading">{g.title}</h2>
                  <div className="deals-grid">
                    {list.map(deal => <DealCard key={deal.id} deal={deal} category="ride" />)}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
      <SeoBlock page="rides" />
    </>
  );
}
