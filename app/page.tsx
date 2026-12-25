import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import HomeSections from "@/components/lifestyle/HomeSections";
import HotDeals from "@/components/HotDeals";
import type { Deal } from "@/lib/types";
import SeoBlock from "@/components/seo/SeoBlock";
import { pageMeta, SITE_URL } from "@/lib/seo";
import { getFoodDeals, getSupermarketDeals, getElectronicsDeals, getAirlineDeals, getRideDeals } from "@/lib/dealsData";
import { getHotDeals, weeklyUpdatedAt } from "@/lib/weeklyDeals";

// Deal previews refresh nightly; malls / hotels / automobile sections weekly (cron + cache tags).
// The page itself re-renders hourly so an ended Hot Deal is swapped for a reserve.
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  path: "/",
  title: { absolute: "SGliving: Singapore Deals Today, Malls, Hotels & COE" },
  description:
    "Today's best Singapore deals — food 1-for-1s, supermarket promos, electronics sales and cheap flights from Changi — plus mall, hotel and COE guides.",
  socialTitle: "SGliving — Singapore Deals, Malls, Hotels & COE",
});

const webAppJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "SGliving",
  url: SITE_URL,
  description:
    "Singapore's daily deals hub — food deals, supermarket promotions, electronics sales and cheap flights, plus commute price comparison.",
  applicationCategory: "ShoppingApplication",
  operatingSystem: "Web",
  inLanguage: "en-SG",
  offers: { "@type": "Offer", price: "0", priceCurrency: "SGD" },
  featureList: [
    "Daily Singapore food deals and restaurant promotions — 1-for-1 offers, promo codes",
    "Singapore supermarket deals — NTUC FairPrice, Cold Storage, Giant, Sheng Siong, Don Don Donki",
    "Singapore electronics deals — Harvey Norman, Courts, Best Denki, Challenger, Gain City",
    "Singapore airline deals — cheap flights from Changi, Scoot, AirAsia, Jetstar, SIA",
    "Singapore commute price comparison — Grab, TADA, Gojek, Flexar, GetGo, MRT/bus",
    "Deals updated nightly via automated aggregation",
    "Search and filter by category, store, tag or keyword",
  ],
};

// Keep long-expired posts off the home page when a source channel goes quiet.
const MAX_DEAL_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const isRecent = (date: string) => Date.now() - new Date(date).getTime() <= MAX_DEAL_AGE_MS;

export default async function HomePage() {
  const [food, supermarket, electronics, airline] = await Promise.all([
    getFoodDeals(), getSupermarketDeals(), getElectronicsDeals(), getAirlineDeals(),
  ]);
  const hot = getHotDeals();
  // A deal already shown under Hot Deals is not repeated in its category preview.
  const hotIds = new Set(hot.map(d => d.id));
  const preview = (deals: Deal[]) => deals.filter(d => !hotIds.has(d.id)).slice(0, 3);
  const previews = {
    food: preview(food.deals),
    supermarket: preview(supermarket.deals.filter(d => isRecent(d.date))),
    electronics: preview(electronics.deals),
    rides: preview(getRideDeals().deals),
    airline: airline.deals.slice(0, 3),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }} />
      <HomeClient hotDeals={<HotDeals deals={hot} updatedAt={weeklyUpdatedAt} />} lifestyle={<HomeSections />} previews={previews} />
      <SeoBlock page="home" />
    </>
  );
}
