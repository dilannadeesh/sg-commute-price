import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sgliving.life";

export const metadata: Metadata = pageMeta({
  path: "/ride-deals",
  title: "Grab, TADA & GetGo Promo Codes Singapore",
  description: "Ride-hailing and car sharing promo codes in Singapore for Grab, TADA, Gojek, GetGo and Tribecar, with minimum spend and end dates checked weekly.",
});

/* ── Structured data ─────────────────────────────────────────────────────────── */

const collectionJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Singapore Ride-Hailing and Car Sharing Deals",
  description:
    "Weekly list of ride-hailing and car sharing promo codes in Singapore, with minimum spend, card and end date for each.",
  url: `${SITE_URL}/ride-deals`,
  inLanguage: "en-SG",
  about: { "@type": "Thing", name: "Singapore ride-hailing and car sharing promotions" },
  publisher: { "@type": "Organization", name: "SGliving", url: SITE_URL },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "SGliving", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Ride & Car Sharing Deals", item: `${SITE_URL}/ride-deals` },
  ],
};


export default function RideDealsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {children}
    </>
  );
}
